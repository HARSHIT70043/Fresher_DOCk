from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


def new_user_document(
    name: str,
    email: str,
    password_hash: str,
    target_role: str = "",
    college: str = "",
    degree: str = "",
    graduation_year: str = "",
    skills: Optional[List[str]] = None,
    bio: str = "",
    preferred_locations: Optional[List[str]] = None,
    preferred_job_types: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Build a MongoDB user document."""
    now = datetime.now(timezone.utc)
    return {
        "name": name.strip(),
        "email": email.strip().lower(),
        "password_hash": password_hash,
        "target_role": target_role.strip(),
        "college": college.strip(),
        "degree": degree.strip(),
        "graduation_year": graduation_year.strip(),
        "skills": skills or [],
        "bio": bio.strip(),
        "preferred_locations": preferred_locations or [],
        "preferred_job_types": preferred_job_types or ["Internship", "Full-time"],
        "email_alerts": True,
        "interview_reminders": True,
        "created_at": now,
        "updated_at": now,
    }
