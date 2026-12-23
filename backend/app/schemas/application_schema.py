from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field

ApplicationStatus = Literal[
    "saved",
    "applied",
    "under_review",
    "assessment",
    "interviewing",
    "offer",
    "rejected",
]


class ApplicationCreateRequest(BaseModel):
    company: str = Field(..., min_length=1, max_length=150)
    role: str = Field(..., min_length=1, max_length=150)
    status: ApplicationStatus = "saved"
    job_id: Optional[str] = None
    resume_id: Optional[str] = None
    location: str = Field(default="", max_length=120)
    salary: str = Field(default="", max_length=100)
    notes: str = Field(default="", max_length=3000)
    applied_date: Optional[str] = None


class ApplicationUpdateRequest(BaseModel):
    company: Optional[str] = Field(default=None, min_length=1, max_length=150)
    role: Optional[str] = Field(default=None, min_length=1, max_length=150)
    status: Optional[ApplicationStatus] = None
    resume_id: Optional[str] = None
    location: Optional[str] = Field(default=None, max_length=120)
    salary: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=3000)
    applied_date: Optional[str] = None


class ApplicationResponse(BaseModel):
    id: str
    user_id: str
    company: str
    role: str
    status: ApplicationStatus
    job_id: Optional[str] = None
    resume_id: Optional[str] = None
    location: str = ""
    salary: str = ""
    notes: str = ""
    applied_date: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
