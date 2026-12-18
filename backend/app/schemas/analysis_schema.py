from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class AnalyzeResumeRequest(BaseModel):
    resume_id: str = Field(..., min_length=1)
    job_title: str = Field(..., min_length=2, max_length=150)
    job_description: str = Field(..., min_length=20, max_length=15000)
    job_id: Optional[str] = None


class AnalysisResponse(BaseModel):
    id: str
    user_id: str
    resume_id: str
    job_id: Optional[str] = None
    job_title: str
    job_description: str
    match_score: int
    matched_skills: List[str] = Field(default_factory=list)
    missing_skills: List[str] = Field(default_factory=list)
    strengths: List[str] = Field(default_factory=list)
    improvements: List[str] = Field(default_factory=list)
    rewritten_bullets: List[str] = Field(default_factory=list)
    summary: str = ""
    created_at: Optional[datetime] = None
