from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


def new_analysis_document(
    user_id: str,
    resume_id: str,
    job_title: str,
    job_description: str,
    match_score: int,
    matched_skills: List[str],
    missing_skills: List[str],
    strengths: List[str],
    improvements: List[str],
    rewritten_bullets: List[str],
    summary: str,
    job_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Build a MongoDB resume-vs-JD analysis document."""
    now = datetime.now(timezone.utc)
    return {
        "user_id": user_id,
        "resume_id": resume_id,
        "job_id": job_id,
        "job_title": job_title.strip(),
        "job_description": job_description.strip(),
        "match_score": match_score,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "strengths": strengths,
        "improvements": improvements,
        "rewritten_bullets": rewritten_bullets,
        "summary": summary,
        "created_at": now,
    }
