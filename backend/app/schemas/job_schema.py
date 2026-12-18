from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class JobCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    company: str = Field(..., min_length=1, max_length=150)
    location: str = Field(default="Remote", max_length=120)
    job_type: str = Field(default="Full-time", max_length=60)
    experience_level: str = Field(default="Mid-level", max_length=60)
    salary_range: str = Field(default="", max_length=100)
    description: str = Field(..., min_length=10, max_length=15000)
    required_skills: List[str] = Field(default_factory=list)
    preferred_skills: List[str] = Field(default_factory=list)
    apply_url: str = Field(default="", max_length=300)


class JobResponse(BaseModel):
    id: str
    user_id: str
    title: str
    company: str
    location: str
    job_type: str
    experience_level: str
    salary_range: str = ""
    description: str
    required_skills: List[str] = Field(default_factory=list)
    preferred_skills: List[str] = Field(default_factory=list)
    apply_url: str = ""
    is_seeded: bool = False
    created_at: Optional[datetime] = None


class DiscoveredJobItem(BaseModel):
    id: str
    title: str
    company: str
    location: str
    job_type: str = "Full-time"
    experience_level: str = "Mid-level"
    salary_range: str = ""
    description: str = ""
    required_skills: List[str] = Field(default_factory=list)
    apply_url: str = ""
    source: str
    is_remote: bool = True
    posted_at: str = ""


class PortalLinkItem(BaseModel):
    platform: str
    badge: str
    url: str


class JobDiscoverResponse(BaseModel):
    items: List[DiscoveredJobItem] = Field(default_factory=list)
    total: int = 0
    page: int = 1
    limit: int = 12
    total_pages: int = 1
    sources_scanned: List[str] = Field(default_factory=list)
    cached: bool = False
    portal_links: List[PortalLinkItem] = Field(default_factory=list)
