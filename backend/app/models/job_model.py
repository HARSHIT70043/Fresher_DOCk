from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


def new_job_document(
    user_id: str,
    title: str,
    company: str,
    location: str = "Remote",
    job_type: str = "Full-time",
    experience_level: str = "Mid-level",
    salary_range: str = "",
    description: str = "",
    required_skills: Optional[List[str]] = None,
    preferred_skills: Optional[List[str]] = None,
    apply_url: str = "",
    is_seeded: bool = False,
) -> Dict[str, Any]:
    """Build a MongoDB job document."""
    now = datetime.now(timezone.utc)
    return {
        "user_id": user_id,
        "title": title.strip(),
        "company": company.strip(),
        "location": location.strip(),
        "job_type": job_type.strip(),
        "experience_level": experience_level.strip(),
        "salary_range": salary_range.strip(),
        "description": description.strip(),
        "required_skills": required_skills or [],
        "preferred_skills": preferred_skills or [],
        "apply_url": apply_url.strip(),
        "is_seeded": is_seeded,
        "created_at": now,
        "updated_at": now,
    }
