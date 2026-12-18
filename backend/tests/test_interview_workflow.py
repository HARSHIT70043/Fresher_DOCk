import json
from fastapi.testclient import TestClient

from app.main import create_app
from app.rag.chains import (
    AnswerEvaluator,
    FollowUpGenerator,
    InterviewQuestionGenerator,
    InterviewReportChain,
)
from app.repositories.interview_repository import InterviewRepository
from app.repositories.resume_repository import ResumeRepository
from app.routes import interview_routes, resume_routes
from app.services.answer_evaluation_service import AnswerEvaluationService
from app.services.interview_question_service import InterviewQuestionService
from app.services.interview_report_service import InterviewReportService
from app.services.interview_service import InterviewService
from app.services.resume_processing_service import ResumeProcessingService
from app.services.retrieval_service import RetrievalService


def _build_mocked_interview_controller(fake_db, memory_pinecone_service):
    call_counter = {"q": 0}

    def fake_q_llm(_messages):
        call_counter["q"] += 1
        return json.dumps(
            {
                "question": f"Explain the JWT authentication and MongoDB schema in your Wanderlust project (Q{call_counter['q']}).",
                "topic": "Wanderlust Architecture",
                "difficulty": "intermediate",
                "rationale": "Grounded in retrieved project chunk",
            }
        )

    def fake_followup_llm(_messages):
        return json.dumps(
            {
                "question": "How did you protect routes from unauthorized access when JWT tokens expire?",
                "topic": "JWT Security",
                "difficulty": "intermediate",
                "is_follow_up": True,
            }
        )

    def fake_eval_llm(_messages):
        return json.dumps(
            {
                "score": 8.0,
                "technical_accuracy": 8.5,
                "conceptual_understanding": 8.0,
                "communication": 7.5,
                "depth": 8.0,
                "relevance": 9.0,
                "problem_solving": 8.0,
                "verdict": "strong",
                "strengths": ["Clear explanation of middleware verification"],
                "weaknesses": ["Could detail refresh token rotation"],
                "missing_points": ["Token revocation strategy"],
                "suggestions": ["Mention HTTP-only cookie flags and short TTLs."],
                "ideal_answer": "Verify JWT signature in middleware using HTTP-only cookies and short-lived access tokens.",
                "follow_up_recommended": True,
            }
        )

    def fake_report_llm(_messages):
        return json.dumps(
            {
                "preparation_recommendations": [
                    "Practice explaining token refresh and revocation trade-offs."
                ],
                "recommended_revision_topics": ["JWT Security", "Database Indexing"],
                "suggested_practice_questions": [
                    "How would you scale session invalidation across multiple API instances?"
                ],
            }
        )

    resume_repo = ResumeRepository(db=fake_db)
    interview_repo = InterviewRepository(db=fake_db)
    retrieval_service = RetrievalService(pinecone_service=memory_pinecone_service)
    processing_service = ResumeProcessingService(
        resume_repo=resume_repo, pinecone_service=memory_pinecone_service
    )
    question_service = InterviewQuestionService(
        retrieval_service=retrieval_service,
        question_generator=InterviewQuestionGenerator(llm_invoker=fake_q_llm),
        follow_up_generator=FollowUpGenerator(llm_invoker=fake_followup_llm),
    )
    evaluation_service = AnswerEvaluationService(
        retrieval_service=retrieval_service,
        answer_evaluator=AnswerEvaluator(llm_invoker=fake_eval_llm),
    )
    report_service = InterviewReportService(
        report_chain=InterviewReportChain(llm_invoker=fake_report_llm)
    )
    service = InterviewService(
        interview_repo=interview_repo,
        resume_repo=resume_repo,
        processing_service=processing_service,
        question_service=question_service,
        evaluation_service=evaluation_service,
        report_service=report_service,
    )
    interview_routes.controller.interview_service = service
    interview_routes.controller.processing_service = processing_service
    resume_routes.controller.service.processing_service = processing_service


def test_complete_interview_workflow_and_ownership(fake_db, memory_pinecone_service):
    _build_mocked_interview_controller(fake_db, memory_pinecone_service)
    app = create_app()
    client = TestClient(app)

    # 1. Register User A
    reg_a = client.post(
        "/api/auth/register",
        json={
            "name": "Alice Candidate",
            "email": "alice@example.com",
            "password": "Password123!",
            "target_role": "Full-Stack Engineer",
        },
    )
    assert reg_a.status_code == 200

    # 2. Create Resume for User A
    res_resp = client.post(
        "/api/resumes",
        json={
            "title": "Alice MERN & FastAPI Resume",
            "personal_summary": "Full-stack developer experienced in MERN and FastAPI.",
            "technical_skills": ["React", "Node.js", "MongoDB", "JWT", "Cloudinary"],
            "projects": [
                {
                    "name": "Wanderlust",
                    "tech_stack": ["React", "Node.js", "MongoDB", "JWT", "Cloudinary"],
                    "description": "Built listing platform with JWT authentication and Cloudinary uploads.",
                    "highlights": ["HTTP-only cookies for auth"],
                }
            ],
        },
    )
    assert res_resp.status_code == 200
    resume_id = res_resp.json()["id"]

    # 3. Process resume -> Qdrant indexing (and verify reuse on 2nd call)
    proc_1 = client.post(f"/api/interviews/process-resume/{resume_id}")
    assert proc_1.status_code == 200
    assert proc_1.json()["reused_existing"] is False
    assert proc_1.json()["chunk_count"] >= 2

    proc_2 = client.post(f"/api/interviews/process-resume/{resume_id}")
    assert proc_2.status_code == 200
    assert proc_2.json()["reused_existing"] is True

    # 4. Start Interview Session
    start_resp = client.post(
        "/api/interviews/start",
        json={
            "resume_id": resume_id,
            "mode": "project",
            "target_role": "Full-Stack Engineer",
            "difficulty": "intermediate",
            "duration_minutes": 30,
            "total_questions": 5,
        },
    )
    assert start_resp.status_code == 200
    session = start_resp.json()
    session_id = session["id"]
    assert session["status"] == "in_progress"
    assert len(session["questions"]) == 1
    assert "Wanderlust" in session["current_question"]["question_text"]
    assert "ideal_answer" not in session["current_question"]

    # 5. Pause & Resume
    pause_resp = client.post(
        f"/api/interviews/{session_id}/pause", json={"elapsed_seconds": 45}
    )
    assert pause_resp.status_code == 200
    assert pause_resp.json()["status"] == "paused"

    resume_resp = client.post(f"/api/interviews/{session_id}/resume")
    assert resume_resp.status_code == 200
    assert resume_resp.json()["status"] == "in_progress"

    # 6. Submit Answer -> Evaluation returned with ideal_answer
    ans_resp = client.post(
        f"/api/interviews/{session_id}/answer",
        json={
            "answer_text": "I used JWT signed with HS256 stored in HTTP-only cookies and verified in middleware.",
            "input_mode": "text",
            "elapsed_seconds": 90,
        },
    )
    assert ans_resp.status_code == 200
    ans_data = ans_resp.json()
    assert ans_data["evaluation"]["score"] == 8.0
    assert ans_data["evaluation"]["verdict"] == "strong"
    assert "HTTP-only cookies" in ans_data["evaluation"]["ideal_answer"]

    # 7. Next Question triggers adaptive follow-up
    next_resp = client.post(
        f"/api/interviews/{session_id}/next-question",
        json={"elapsed_seconds": 100},
    )
    assert next_resp.status_code == 200
    next_session = next_resp.json()
    assert len(next_session["questions"]) == 2
    assert next_session["current_question"]["is_follow_up"] is True

    # 8. End Interview & Generate Report + PDF
    end_resp = client.post(
        f"/api/interviews/{session_id}/end", json={"elapsed_seconds": 150}
    )
    assert end_resp.status_code == 200
    assert end_resp.json()["status"] == "completed"

    rep_resp = client.get(f"/api/interviews/{session_id}/report")
    assert rep_resp.status_code == 200
    report = rep_resp.json()
    assert report["overall_score"] == 8.0
    assert report["questions_answered_correctly"] == 1
    assert "JWT Security" in report["recommended_revision_topics"]

    pdf_resp = client.get(f"/api/interviews/{session_id}/report/pdf")
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF")

    # 9. Verify session ownership isolation with User B
    client.post("/api/auth/logout")
    reg_b = client.post(
        "/api/auth/register",
        json={
            "name": "Bob Intruder",
            "email": "bob@example.com",
            "password": "Password123!",
        },
    )
    assert reg_b.status_code == 200

    forbidden_get = client.get(f"/api/interviews/sessions/{session_id}")
    assert forbidden_get.status_code == 404
    forbidden_report = client.get(f"/api/interviews/{session_id}/report")
    assert forbidden_report.status_code == 404


def test_job_description_mode_validation_and_resume_sync(fake_db, memory_pinecone_service):
    _build_mocked_interview_controller(fake_db, memory_pinecone_service)
    app = create_app()
    client = TestClient(app)

    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Dana Dev",
            "email": "dana@example.com",
            "password": "Password123!",
        },
    )
    assert reg.status_code == 200

    res_resp = client.post(
        "/api/resumes",
        json={
            "title": "Dana Python Resume",
            "technical_skills": ["Python", "FastAPI", "Qdrant"],
            "projects": [
                {
                    "name": "VectorSearch",
                    "tech_stack": ["Python", "Qdrant"],
                    "description": "Semantic search service for candidate resumes.",
                    "highlights": [],
                }
            ],
        },
    )
    assert res_resp.status_code == 200
    resume_id = res_resp.json()["id"]

    # JD mode without job_description should return 400
    bad_start = client.post(
        "/api/interviews/start",
        json={
            "resume_id": resume_id,
            "mode": "job_description",
            "target_role": "AI Engineer",
            "job_description": "   ",
            "difficulty": "advanced",
            "duration_minutes": 30,
            "total_questions": 5,
        },
    )
    assert bad_start.status_code == 400

    # JD mode with valid job_description succeeds and indexes Qdrant
    good_start = client.post(
        "/api/interviews/start",
        json={
            "resume_id": resume_id,
            "mode": "job_description",
            "target_role": "AI Engineer",
            "job_description": "Build RAG pipelines with FastAPI, LangChain, Groq, and Qdrant.",
            "difficulty": "advanced",
            "duration_minutes": 30,
            "total_questions": 5,
        },
    )
    assert good_start.status_code == 200
    assert memory_pinecone_service.count_resume_chunks(
        user_id=good_start.json()["user_id"], resume_id=resume_id
    ) >= 1

    # Deleting resume cleans up Pinecone vectors
    del_resp = client.delete(f"/api/resumes/{resume_id}")
    assert del_resp.status_code == 200
    assert memory_pinecone_service.count_resume_chunks(
        user_id=good_start.json()["user_id"], resume_id=resume_id
    ) == 0
