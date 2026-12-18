from typing import Any, Dict, List, Optional

from app.rag.chains import FollowUpGenerator, InterviewQuestionGenerator
from app.schemas.evaluation_schema import EvaluationResult
from app.services.retrieval_service import RetrievalService


MODE_QUERY_TEMPLATES: Dict[str, List[str]] = {
    "resume": [
        "technical skills, programming languages, frameworks, and core strengths",
        "software projects, architecture, technologies used, and impact",
        "work experience, internships, responsibilities, and engineering challenges",
        "education, certifications, and key technical achievements",
    ],
    "technical": [
        "programming languages, backend frameworks, frontend frameworks, databases",
        "data structures, algorithms, OOP, APIs, authentication, and system internals",
        "database design, MongoDB, SQL, caching, performance, and concurrency",
    ],
    "project": [
        "project architecture, backend APIs, database schema, and technology choices",
        "authentication, JWT, security, file uploads, and error handling in projects",
        "performance bottlenecks, scalability, testing, and trade-offs in projects",
    ],
    "hr": [
        "personal summary, career motivation, teamwork, and communication",
        "challenging project situations, internship collaboration, and achievements",
    ],
    "job_description": [
        "required skills, project experience, and responsibilities matching job description",
    ],
}


class InterviewQuestionService:
    """Orchestrates semantic retrieval + LangChain/Groq adaptive question generation."""

    def __init__(
        self,
        retrieval_service: Optional[RetrievalService] = None,
        question_generator: Optional[InterviewQuestionGenerator] = None,
        follow_up_generator: Optional[FollowUpGenerator] = None,
    ) -> None:
        self.retrieval_service = retrieval_service or RetrievalService()
        self.question_generator = question_generator or InterviewQuestionGenerator()
        self.follow_up_generator = follow_up_generator or FollowUpGenerator()

    @staticmethod
    def _resolve_difficulty(
        base_difficulty: str,
        question_number: int,
        total_questions: int,
        last_score: Optional[float],
    ) -> str:
        levels = ["beginner", "intermediate", "advanced"]
        idx = levels.index(base_difficulty) if base_difficulty in levels else 1
        if last_score is not None:
            if last_score >= 8.5 and idx < 2:
                idx += 1
            elif last_score <= 4.0 and idx > 0:
                idx -= 1
        elif total_questions >= 4 and question_number > (total_questions * 0.7) and idx < 2:
            idx += 1
        return levels[idx]

    @staticmethod
    def _build_query(
        mode: str,
        target_role: str,
        question_number: int,
        job_description: str,
        topic_hint: str,
        last_answer: str,
    ) -> str:
        if topic_hint:
            return f"{topic_hint} for {target_role}"
        if mode == "job_description" and job_description:
            snippet = job_description[:450]
            return f"Candidate skills and projects relevant to {target_role}: {snippet}"
        templates = MODE_QUERY_TEMPLATES.get(mode, MODE_QUERY_TEMPLATES["resume"])
        base = templates[(question_number - 1) % len(templates)]
        if last_answer:
            return f"{base}. Related to: {last_answer[:180]}"
        return f"{target_role}: {base}"

    def generate_next_question(
        self,
        session: Dict[str, Any],
        topic_hint: str = "",
    ) -> Dict[str, Any]:
        """Retrieve relevant resume context from Qdrant and generate the next adaptive question."""
        user_id = session["user_id"]
        resume_id = session["resume_id"]
        mode = session["mode"]
        target_role = session["target_role"]
        base_difficulty = session["difficulty"]
        total_questions = session["total_questions"]
        job_description = session.get("job_description", "")

        questions: List[Dict[str, Any]] = session.get("questions") or []
        answers: List[Dict[str, Any]] = session.get("answers") or []
        evaluations: List[Dict[str, Any]] = session.get("evaluations") or []
        previous_questions = [q["question_text"] for q in questions]
        topics_covered = session.get("topics_covered") or []

        next_number = len(questions) + 1
        last_answer_text = answers[-1]["answer_text"] if answers else ""
        last_eval_dict = evaluations[-1]["evaluation"] if evaluations else None
        last_score = last_eval_dict.get("score") if last_eval_dict else None

        effective_difficulty = self._resolve_difficulty(
            base_difficulty=base_difficulty,
            question_number=next_number,
            total_questions=total_questions,
            last_score=last_score,
        )

        section_filter = "projects" if mode == "project" else None
        query = self._build_query(
            mode=mode,
            target_role=target_role,
            question_number=next_number,
            job_description=job_description,
            topic_hint=topic_hint,
            last_answer=last_answer_text,
        )

        retrieved = self.retrieval_service.retrieve_context(
            user_id=user_id,
            resume_id=resume_id,
            query=query,
            section=section_filter,
        )
        # Fallback if project-only filter had no chunks
        if section_filter and not retrieved["documents"]:
            retrieved = self.retrieval_service.retrieve_context(
                user_id=user_id,
                resume_id=resume_id,
                query=query,
                section=None,
            )

        context_text = retrieved["context_text"]
        retrieved_sections = retrieved["sections"]

        # Decide whether to ask a context-aware follow-up (avoid >2 consecutive follow-ups)
        recent_followups = sum(1 for q in questions[-2:] if q.get("is_follow_up"))
        should_follow_up = (
            not topic_hint
            and len(questions) > 0
            and len(answers) == len(questions)
            and last_eval_dict is not None
            and bool(last_eval_dict.get("follow_up_recommended", False))
            and recent_followups < 2
            and mode in ("resume", "project", "technical", "job_description")
        )

        if should_follow_up:
            last_question = questions[-1]
            eval_model = EvaluationResult(**last_eval_dict)
            generated = self.follow_up_generator.generate(
                mode=mode,
                target_role=target_role,
                difficulty=effective_difficulty,
                resume_context=context_text,
                previous_question=last_question["question_text"],
                candidate_answer=last_answer_text,
                evaluation=eval_model,
                previous_questions=previous_questions,
            )
            parent_q_num = last_question["question_number"]
        else:
            generated = self.question_generator.generate(
                mode=mode,
                target_role=target_role,
                difficulty=effective_difficulty,
                question_number=next_number,
                total_questions=total_questions,
                resume_context=context_text,
                job_description=job_description,
                previous_questions=previous_questions,
                topics_covered=topics_covered,
                topic_hint=topic_hint,
            )
            parent_q_num = None

        # Prevent exact duplicate question
        if generated["question"].strip().lower() in {
            q.strip().lower() for q in previous_questions
        }:
            generated = self.question_generator.generate(
                mode=mode,
                target_role=target_role,
                difficulty=effective_difficulty,
                question_number=next_number,
                total_questions=total_questions,
                resume_context=context_text,
                job_description=job_description,
                previous_questions=previous_questions,
                topics_covered=topics_covered,
                topic_hint=f"Ask a completely distinct angle different from: {generated['question']}",
            )
            parent_q_num = None

        return {
            "question_number": next_number,
            "question_text": generated["question"],
            "topic": generated["topic"],
            "difficulty": generated["difficulty"],
            "is_follow_up": bool(generated.get("is_follow_up", False)),
            "parent_question_number": parent_q_num,
            "retrieved_sections": retrieved_sections,
        }
