from datetime import datetime, timezone
from typing import Any, Dict, Optional


def new_application_document(
    user_id: str,
    company: str,
    role: str,
    status: str = "saved",
    job_id: Optional[str] = None,
    resume_id: Optional[str] = None,
    location: str = "",
    salary: str = "",
    notes: str = "",
    applied_date: Optional[str] = None,
) -> Dict[str, Any]:
    """Build a MongoDB job application tracking document."""
    now = datetime.now(timezone.utc)
    return {
        "user_id": user_id,
        "company": company.strip(),
        "role": role.strip(),
        "status": status,  # saved | applied | interviewing | offer | rejected
        "job_id": job_id,
        "resume_id": resume_id,
        "location": location.strip(),
        "salary": salary.strip(),
        "notes": notes.strip(),
        "applied_date": applied_date or now.date().isoformat(),
        "created_at": now,
        "updated_at": now,
    }
