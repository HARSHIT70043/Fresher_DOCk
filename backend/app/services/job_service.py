from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status

from app.models.job_model import new_job_document
from app.repositories.job_repository import JobRepository
from app.schemas.job_schema import JobCreateRequest

SEEDED_JOBS = [
    {
        "title": "Full-Stack AI Engineer",
        "company": "Vanguard Labs",
        "location": "Remote (US/India)",
        "job_type": "Full-time",
        "experience_level": "Mid-level",
        "salary_range": "$110,000 - $145,000",
        "description": (
            "Build production RAG pipelines using LangChain, Qdrant, FastAPI, Python, and React. "
            "Design scalable MongoDB schemas, implement JWT/cookie authentication, and optimize LLM latency."
        ),
        "required_skills": ["Python", "FastAPI", "React", "LangChain", "Qdrant", "MongoDB"],
        "preferred_skills": ["Docker", "Redis", "Redux Toolkit", "Tailwind CSS"],
    },
    {
        "title": "Backend Python / FastAPI Developer",
        "company": "CloudScale Systems",
        "location": "Bengaluru / Hybrid",
        "job_type": "Full-time",
        "experience_level": "Junior - Mid",
        "salary_range": "$75,000 - $105,000",
        "description": (
            "Develop RESTful APIs in Python 3.12 and FastAPI backed by MongoDB Atlas. "
            "Implement authentication, rate limiting, automated pytest suites, and async task processing."
        ),
        "required_skills": ["Python", "FastAPI", "MongoDB", "REST APIs", "pytest", "JWT"],
        "preferred_skills": ["Docker", "CI/CD", "Pydantic"],
    },
    {
        "title": "MERN Stack Software Engineer",
        "company": "Nexora Digital",
        "location": "Remote",
        "job_type": "Full-time",
        "experience_level": "Entry - Mid",
        "salary_range": "$70,000 - $95,000",
        "description": (
            "Build responsive React + Redux Toolkit web applications paired with Node.js/Express or Python backends, "
            "MongoDB databases, secure authentication, and cloud media storage."
        ),
        "required_skills": ["React", "JavaScript", "Node.js", "MongoDB", "Redux Toolkit", "REST APIs"],
        "preferred_skills": ["Tailwind CSS", "TypeScript", "AWS"],
    },
    {
        "title": "Frontend React Developer",
        "company": "PixelForge Studio",
        "location": "Austin, TX / Remote",
        "job_type": "Full-time",
        "experience_level": "Mid-level",
        "salary_range": "$90,000 - $120,000",
        "description": (
            "Craft modern accessible React dashboards with Vite, Tailwind CSS, Redux Toolkit, "
            "Recharts data visualizations, and React Hook Form."
        ),
        "required_skills": ["React", "Tailwind CSS", "Redux Toolkit", "JavaScript", "Vite"],
        "preferred_skills": ["Recharts", "Accessibility", "Testing Library"],
    },
]


class JobService:
    """Service for job discovery and saved job descriptions."""

    def __init__(self, job_repo: Optional[JobRepository] = None) -> None:
        self.job_repo = job_repo or JobRepository()

    def ensure_seeded_jobs(self) -> None:
        if self.job_repo.count_seeded() == 0:
            for item in SEEDED_JOBS:
                doc = new_job_document(user_id="system", is_seeded=True, **item)
                self.job_repo.insert(doc)

    def list_jobs(self, user_id: str, query: str = "") -> List[Dict[str, Any]]:
        self.ensure_seeded_jobs()
        jobs = self.job_repo.list_accessible(user_id=user_id)
        if not query.strip():
            return jobs
        q = query.strip().lower()
        return [
            j
            for j in jobs
            if q in j.get("title", "").lower()
            or q in j.get("company", "").lower()
            or q in j.get("description", "").lower()
            or any(q in s.lower() for s in j.get("required_skills", []))
        ]

    def create_job(self, user_id: str, payload: JobCreateRequest) -> Dict[str, Any]:
        doc = new_job_document(
            user_id=user_id,
            title=payload.title,
            company=payload.company,
            location=payload.location,
            job_type=payload.job_type,
            experience_level=payload.experience_level,
            salary_range=payload.salary_range,
            description=payload.description,
            required_skills=payload.required_skills,
            preferred_skills=payload.preferred_skills,
            apply_url=payload.apply_url,
            is_seeded=False,
        )
        return self.job_repo.insert(doc)

    def delete_job(self, user_id: str, job_id: str) -> bool:
        deleted = self.job_repo.delete_owned(job_id, user_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Job not found or cannot be deleted.",
            )
        return True
