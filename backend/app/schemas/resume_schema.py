from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ContactInfo(BaseModel):
    full_name: str = Field(default="", max_length=120)
    email: str = Field(default="", max_length=120)
    phone: str = Field(default="", max_length=40)
    location: str = Field(default="", max_length=120)
    linkedin: str = Field(default="", max_length=250)
    github: str = Field(default="", max_length=250)
    portfolio: str = Field(default="", max_length=250)


class ExperienceItem(BaseModel):
    company: str = Field(default="", max_length=150)
    role: str = Field(default="", max_length=150)
    duration: str = Field(default="", max_length=100)
    location: str = Field(default="", max_length=120)
    description: str = Field(default="", max_length=3000)
    highlights: List[str] = Field(default_factory=list)


class ProjectItem(BaseModel):
    name: str = Field(default="", max_length=150)
    tech_stack: List[str] = Field(default_factory=list)
    duration: str = Field(default="", max_length=100)
    url: str = Field(default="", max_length=250)
    description: str = Field(default="", max_length=3000)
    highlights: List[str] = Field(default_factory=list)


class EducationItem(BaseModel):
    institution: str = Field(default="", max_length=200)
    degree: str = Field(default="", max_length=150)
    field_of_study: str = Field(default="", max_length=150)
    duration: str = Field(default="", max_length=100)
    gpa: str = Field(default="", max_length=30)


class ResumeCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    personal_summary: str = Field(default="", max_length=3000)
    contact: ContactInfo = Field(default_factory=ContactInfo)
    technical_skills: List[str] = Field(default_factory=list)
    experience: List[ExperienceItem] = Field(default_factory=list)
    projects: List[ProjectItem] = Field(default_factory=list)
    education: List[EducationItem] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    achievements: List[str] = Field(default_factory=list)


class ResumeUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=150)
    personal_summary: Optional[str] = Field(default=None, max_length=3000)
    contact: Optional[ContactInfo] = None
    technical_skills: Optional[List[str]] = None
    experience: Optional[List[ExperienceItem]] = None
    projects: Optional[List[ProjectItem]] = None
    education: Optional[List[EducationItem]] = None
    certifications: Optional[List[str]] = None
    achievements: Optional[List[str]] = None


class ResumeResponse(BaseModel):
    id: str
    user_id: str
    title: str
    personal_summary: str = ""
    contact: Dict[str, Any] = Field(default_factory=dict)
    technical_skills: List[str] = Field(default_factory=list)
    experience: List[Dict[str, Any]] = Field(default_factory=list)
    projects: List[Dict[str, Any]] = Field(default_factory=list)
    education: List[Dict[str, Any]] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    achievements: List[str] = Field(default_factory=list)
    raw_text: str = ""
    source_type: str = "builder"
    source_filename: Optional[str] = None
    indexed_chunk_count: int = 0
    last_indexed_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
