from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


def new_resume_document(
    user_id: str,
    title: str,
    personal_summary: str = "",
    contact: Optional[Dict[str, Any]] = None,
    technical_skills: Optional[List[str]] = None,
    experience: Optional[List[Dict[str, Any]]] = None,
    projects: Optional[List[Dict[str, Any]]] = None,
    education: Optional[List[Dict[str, Any]]] = None,
    certifications: Optional[List[str]] = None,
    achievements: Optional[List[str]] = None,
    raw_text: str = "",
    source_type: str = "builder",
    source_filename: Optional[str] = None,
    content_hash: str = "",
) -> Dict[str, Any]:
    """Build a MongoDB resume document."""
    now = datetime.now(timezone.utc)
    return {
        "user_id": user_id,
        "title": title.strip(),
        "personal_summary": personal_summary.strip(),
        "contact": contact or {},
        "technical_skills": technical_skills or [],
        "experience": experience or [],
        "projects": projects or [],
        "education": education or [],
        "certifications": certifications or [],
        "achievements": achievements or [],
        "raw_text": raw_text,
        "source_type": source_type,  # builder | pdf | docx
        "source_filename": source_filename,
        "content_hash": content_hash,
        "indexed_hash": None,
        "indexed_chunk_count": 0,
        "last_indexed_at": None,
        "created_at": now,
        "updated_at": now,
    }
