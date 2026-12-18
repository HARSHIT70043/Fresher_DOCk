from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


def new_interview_session_document(
    user_id: str,
    resume_id: str,
    resume_title: str,
    mode: str,
    target_role: str,
    difficulty: str,
    duration_minutes: int,
    total_questions: int,
    job_description: str = "",
) -> Dict[str, Any]:
    """Build a MongoDB interview session document."""
    now = datetime.now(timezone.utc)
    return {
        "user_id": user_id,
        "resume_id": resume_id,
        "resume_title": resume_title,
        "mode": mode,  # resume | technical | project | hr | job_description
        "target_role": target_role.strip(),
        "difficulty": difficulty,  # beginner | intermediate | advanced
        "duration_minutes": duration_minutes,
        "total_questions": total_questions,
        "job_description": job_description.strip(),
        "questions": [],
        "answers": [],
        "evaluations": [],
        "current_question_index": 0,
        "current_topic": "Introduction & Overview",
        "topics_covered": [],
        "elapsed_seconds": 0,
        "start_time": now,
        "paused_at": None,
        "end_time": None,
        "overall_score": 0.0,
        "status": "in_progress",  # in_progress | paused | completed
        "report": None,
        "created_at": now,
        "updated_at": now,
    }


def new_question_entry(
    question_number: int,
    question_text: str,
    topic: str,
    difficulty: str,
    is_follow_up: bool = False,
    parent_question_number: Optional[int] = None,
    retrieved_sections: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Build an embedded interview question item."""
    return {
        "question_number": question_number,
        "question_text": question_text,
        "topic": topic,
        "difficulty": difficulty,
        "is_follow_up": is_follow_up,
        "parent_question_number": parent_question_number,
        "retrieved_sections": retrieved_sections or [],
        "asked_at": datetime.now(timezone.utc),
    }


def new_answer_entry(
    question_number: int,
    answer_text: str,
    input_mode: str = "text",
) -> Dict[str, Any]:
    """Build an embedded candidate answer item."""
    return {
        "question_number": question_number,
        "answer_text": answer_text.strip(),
        "input_mode": input_mode,  # text | voice
        "submitted_at": datetime.now(timezone.utc),
    }
