from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status

from app.models.interview_model import (
    new_answer_entry,
    new_interview_session_document,
    new_question_entry,
)
from app.rag.chains import LLMServiceError
from app.repositories.interview_repository import InterviewRepository
from app.repositories.resume_repository import ResumeRepository
from app.schemas.interview_schema import StartInterviewRequest, SubmitAnswerRequest
from app.services.answer_evaluation_service import AnswerEvaluationService
from app.services.interview_question_service import InterviewQuestionService
from app.services.interview_report_service import InterviewReportService
from app.services.resume_processing_service import ResumeProcessingService


class InterviewService:
    """Orchestrates mock interview session lifecycle, adaptive RAG questioning, and reports."""

    def __init__(
        self,
        interview_repo: Optional[InterviewRepository] = None,
        resume_repo: Optional[ResumeRepository] = None,
        processing_service: Optional[ResumeProcessingService] = None,
        question_service: Optional[InterviewQuestionService] = None,
        evaluation_service: Optional[AnswerEvaluationService] = None,
        report_service: Optional[InterviewReportService] = None,
    ) -> None:
        self.interview_repo = interview_repo or InterviewRepository()
        self.resume_repo = resume_repo or ResumeRepository()
        self.processing_service = processing_service or ResumeProcessingService(
            resume_repo=self.resume_repo
        )
        self.question_service = question_service or InterviewQuestionService()
        self.evaluation_service = evaluation_service or AnswerEvaluationService()
        self.report_service = report_service or InterviewReportService()

    def _get_owned_session(self, user_id: str, session_id: str) -> Dict[str, Any]:
        session = self.interview_repo.get_owned_by_id(session_id, user_id)
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Interview session not found.",
            )
        return session

    @staticmethod
    def _decorate_session(session: Dict[str, Any]) -> Dict[str, Any]:
        questions = session.get("questions") or []
        idx = session.get("current_question_index", 0)
        current_q = questions[idx] if 0 <= idx < len(questions) else (questions[-1] if questions else None)
        return {**session, "current_question": current_q}

    def start_interview(
        self, user_id: str, payload: StartInterviewRequest
    ) -> Dict[str, Any]:
        resume = self.resume_repo.get_owned_by_id(payload.resume_id, user_id)
        if not resume:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected resume not found.",
            )

        if payload.mode == "job_description" and not payload.job_description.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Job description is required for Job Description interview mode.",
            )

        # Ensure resume chunks are indexed in Qdrant (reuses existing embeddings if unchanged)
        self.processing_service.process_and_index_resume(
            user_id=user_id,
            resume_id=payload.resume_id,
        )

        session_doc = new_interview_session_document(
            user_id=user_id,
            resume_id=payload.resume_id,
            resume_title=resume.get("title", "Resume"),
            mode=payload.mode,
            target_role=payload.target_role,
            difficulty=payload.difficulty,
            duration_minutes=payload.duration_minutes,
            total_questions=payload.total_questions,
            job_description=payload.job_description,
        )
        created = self.interview_repo.insert(session_doc)

        try:
            q_data = self.question_service.generate_next_question(created)
        except LLMServiceError as exc:
            self.interview_repo.delete_owned(created["id"], user_id)
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=str(exc),
            ) from exc

        question_entry = new_question_entry(
            question_number=q_data["question_number"],
            question_text=q_data["question_text"],
            topic=q_data["topic"],
            difficulty=q_data["difficulty"],
            is_follow_up=q_data["is_follow_up"],
            parent_question_number=q_data["parent_question_number"],
            retrieved_sections=q_data["retrieved_sections"],
        )
        updated = self.interview_repo.append_question(
            session_id=created["id"],
            user_id=user_id,
            question_entry=question_entry,
            current_topic=q_data["topic"],
        )
        return self._decorate_session(updated or created)

    def list_sessions(self, user_id: str) -> List[Dict[str, Any]]:
        sessions = self.interview_repo.list_sessions_for_user(user_id=user_id)
        return [self._decorate_session(s) for s in sessions]

    def get_session(self, user_id: str, session_id: str) -> Dict[str, Any]:
        return self._decorate_session(self._get_owned_session(user_id, session_id))

    def submit_answer(
        self,
        user_id: str,
        session_id: str,
        payload: SubmitAnswerRequest,
    ) -> Dict[str, Any]:
        session = self._get_owned_session(user_id, session_id)
        if session["status"] == "completed":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This interview session is already completed.",
            )
        if session["status"] == "paused":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Resume the interview session before submitting an answer.",
            )

        questions = session.get("questions") or []
        answers = session.get("answers") or []
        if not questions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No active question in this session.",
            )

        current_question = questions[-1]
        q_num = current_question["question_number"]
        if any(a["question_number"] == q_num for a in answers):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current question has already been answered. Request the next question.",
            )

        try:
            eval_result = self.evaluation_service.evaluate_answer(
                session=session,
                question=current_question,
                answer_text=payload.answer_text,
            )
        except LLMServiceError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=str(exc),
            ) from exc

        answer_entry = new_answer_entry(
            question_number=q_num,
            answer_text=payload.answer_text,
            input_mode=payload.input_mode,
        )
        evaluation_entry = {
            "question_number": q_num,
            "topic": current_question.get("topic", "General"),
            "evaluation": eval_result.model_dump(),
            "evaluated_at": datetime.now(timezone.utc),
        }

        all_scores = [
            float(e["evaluation"]["score"]) for e in (session.get("evaluations") or [])
        ] + [float(eval_result.score)]
        overall_score = round(sum(all_scores) / len(all_scores), 2)

        updated = self.interview_repo.append_answer_and_evaluation(
            session_id=session_id,
            user_id=user_id,
            answer_entry=answer_entry,
            evaluation_entry=evaluation_entry,
            overall_score=overall_score,
            elapsed_seconds=payload.elapsed_seconds,
        )
        has_more = len(questions) < session["total_questions"]
        return {
            "session_id": session_id,
            "question_number": q_num,
            "evaluation": eval_result,
            "has_more_questions": has_more,
            "session": self._decorate_session(updated or session),
        }

    def next_question(
        self,
        user_id: str,
        session_id: str,
        topic_hint: str = "",
        elapsed_seconds: Optional[int] = None,
    ) -> Dict[str, Any]:
        session = self._get_owned_session(user_id, session_id)
        if session["status"] != "in_progress":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot advance question while session is '{session['status']}'.",
            )

        questions = session.get("questions") or []
        answers = session.get("answers") or []
        if len(questions) >= session["total_questions"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Maximum question count reached. End the interview to view your report.",
            )
        if questions and len(answers) < len(questions):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please submit an answer to the current question before requesting the next one.",
            )

        try:
            q_data = self.question_service.generate_next_question(
                session=session, topic_hint=topic_hint
            )
        except LLMServiceError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=str(exc),
            ) from exc

        question_entry = new_question_entry(
            question_number=q_data["question_number"],
            question_text=q_data["question_text"],
            topic=q_data["topic"],
            difficulty=q_data["difficulty"],
            is_follow_up=q_data["is_follow_up"],
            parent_question_number=q_data["parent_question_number"],
            retrieved_sections=q_data["retrieved_sections"],
        )
        if elapsed_seconds is not None:
            self.interview_repo.update_owned(
                session_id, user_id, {"elapsed_seconds": elapsed_seconds}
            )
        updated = self.interview_repo.append_question(
            session_id=session_id,
            user_id=user_id,
            question_entry=question_entry,
            current_topic=q_data["topic"],
        )
        return self._decorate_session(updated or session)

    def pause_interview(
        self,
        user_id: str,
        session_id: str,
        elapsed_seconds: Optional[int] = None,
    ) -> Dict[str, Any]:
        session = self._get_owned_session(user_id, session_id)
        if session["status"] == "completed":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot pause a completed session.",
            )
        now = datetime.now(timezone.utc)
        updates: Dict[str, Any] = {
            "status": "paused",
            "paused_at": now,
            "updated_at": now,
        }
        if elapsed_seconds is not None:
            updates["elapsed_seconds"] = elapsed_seconds
        updated = self.interview_repo.update_owned(session_id, user_id, updates)
        return self._decorate_session(updated or session)

    def resume_interview(self, user_id: str, session_id: str) -> Dict[str, Any]:
        session = self._get_owned_session(user_id, session_id)
        if session["status"] == "completed":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot resume a completed session.",
            )
        now = datetime.now(timezone.utc)
        updated = self.interview_repo.update_owned(
            session_id,
            user_id,
            {"status": "in_progress", "paused_at": None, "updated_at": now},
        )
        return self._decorate_session(updated or session)

    def end_interview(
        self,
        user_id: str,
        session_id: str,
        elapsed_seconds: Optional[int] = None,
    ) -> Dict[str, Any]:
        session = self._get_owned_session(user_id, session_id)
        if session["status"] == "completed" and session.get("report"):
            return self._decorate_session(session)

        report = self.report_service.build_report(session)
        completed = self.interview_repo.complete_session(
            session_id=session_id,
            user_id=user_id,
            overall_score=report["overall_score"],
            report=report,
            elapsed_seconds=elapsed_seconds,
        )
        return self._decorate_session(completed or session)

    def get_report(self, user_id: str, session_id: str) -> Dict[str, Any]:
        session = self._get_owned_session(user_id, session_id)
        if session.get("report"):
            return session["report"]
        if session["status"] != "completed":
            session = self.end_interview(user_id, session_id)
            return session["report"]
        return self.report_service.build_report(session)

    def get_report_pdf(self, user_id: str, session_id: str) -> bytes:
        report = self.get_report(user_id, session_id)
        return self.report_service.generate_pdf(report)

    def get_history(self, user_id: str) -> List[Dict[str, Any]]:
        return self.interview_repo.get_history_summary(user_id=user_id)
