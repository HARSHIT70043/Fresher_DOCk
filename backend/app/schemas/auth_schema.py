from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    target_role: str = Field(default="", max_length=120)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    target_role: Optional[str] = Field(default=None, max_length=120)
    college: Optional[str] = Field(default=None, max_length=160)
    degree: Optional[str] = Field(default=None, max_length=120)
    graduation_year: Optional[str] = Field(default=None, max_length=20)
    skills: Optional[List[str]] = None
    bio: Optional[str] = Field(default=None, max_length=1000)
    preferred_locations: Optional[List[str]] = None
    preferred_job_types: Optional[List[str]] = None
    email_alerts: Optional[bool] = None
    interview_reminders: Optional[bool] = None


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class UserResponse(BaseModel):
    id: str
    name: str
    email: EmailStr
    target_role: str = ""
    college: str = ""
    degree: str = ""
    graduation_year: str = ""
    skills: List[str] = Field(default_factory=list)
    bio: str = ""
    preferred_locations: List[str] = Field(default_factory=list)
    preferred_job_types: List[str] = Field(default_factory=list)
    email_alerts: bool = True
    interview_reminders: bool = True
    created_at: Optional[datetime] = None


class AuthResponse(BaseModel):
    user: UserResponse
    message: str
