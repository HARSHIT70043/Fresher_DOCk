from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

from app.schemas.evaluation_schema import EvaluationResult

InterviewMode = Literal["resume", "technical", "project", "hr", "job_description"]
InterviewDifficulty = Literal["beginner", "intermediate", "advanced"]
InterviewStatus = Literal["in_progress", "paused", "completed"]


class ProcessResumeResponse(BaseModel):
    resume_id: str
    user_id: str
    status: str
    reused_existing: bool
    chunk_count: int
    sections_indexed: List[str] = Field(default_factory=list)


class StartInterviewRequest(BaseModel):
    resume_id: str = Field(..., min_length=1)
    mode: InterviewMode = "resume"
    target_role: str = Field(..., min_length=2, max_length=150)
    job_description: str = Field(default="", max_length=15000)
    difficulty: InterviewDifficulty = "intermediate"
    duration_minutes: int = Field(default=30, ge=5, le=120)
    total_questions: int = Field(default=10, ge=1, le=25)


class SubmitAnswerRequest(BaseModel):
    answer_text: str = Field(..., min_length=1, max_length=10000)
    input_mode: Literal["text", "voice"] = "text"
    elapsed_seconds: Optional[int] = Field(default=None, ge=0)


class NextQuestionRequest(BaseModel):
    topic_hint: Optional[str] = Field(default=None, max_length=120)
    elapsed_seconds: Optional[int] = Field(default=None, ge=0)


class PauseResumeRequest(BaseModel):
    elapsed_seconds: Optional[int] = Field(default=None, ge=0)


class QuestionOut(BaseModel):
    question_number: int
    question_text: str
    topic: str
    difficulty: str
    is_follow_up: bool = False
    parent_question_number: Optional[int] = None
    retrieved_sections: List[str] = Field(default_factory=list)
    asked_at: Optional[datetime] = None


class AnswerOut(BaseModel):
    question_number: int
    answer_text: str
    input_mode: str = "text"
    submitted_at: Optional[datetime] = None


class InterviewSessionResponse(BaseModel):
    id: str
    user_id: str
    resume_id: str
    resume_title: str
    mode: InterviewMode
    target_role: str
    difficulty: InterviewDifficulty
    duration_minutes: int
    total_questions: int
    job_description: str = ""
    questions: List[QuestionOut] = Field(default_factory=list)
    answers: List[AnswerOut] = Field(default_factory=list)
    evaluations: List[Dict[str, Any]] = Field(default_factory=list)
    current_question: Optional[QuestionOut] = None
    current_question_index: int = 0
    current_topic: str = ""
    topics_covered: List[str] = Field(default_factory=list)
    elapsed_seconds: int = 0
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    overall_score: float = 0.0
    status: InterviewStatus
    report: Optional[Dict[str, Any]] = None
    created_at: Optional[datetime] = None


class SubmitAnswerResponse(BaseModel):
    session_id: str
    question_number: int
    evaluation: EvaluationResult
    has_more_questions: bool
    session: InterviewSessionResponse


class InterviewReportResponse(BaseModel):
    session_id: str
    user_id: str
    resume_id: str
    resume_title: str
    mode: str
    target_role: str
    difficulty: str
    overall_score: float
    technical_accuracy: float
    conceptual_understanding: float
    communication: float
    depth: float
    strongest_topics: List[str] = Field(default_factory=list)
    weakest_topics: List[str] = Field(default_factory=list)
    questions_answered_correctly: int = 0
    questions_requiring_improvement: int = 0
    missing_concepts: List[str] = Field(default_factory=list)
    preparation_recommendations: List[str] = Field(default_factory=list)
    recommended_revision_topics: List[str] = Field(default_factory=list)
    suggested_practice_questions: List[str] = Field(default_factory=list)
    topic_scores: List[Dict[str, Any]] = Field(default_factory=list)
    question_breakdown: List[Dict[str, Any]] = Field(default_factory=list)
    disclaimer: str = (
        "This AI mock interview report is generated for practice and self-assessment only, "
        "not as an objectively validated hiring decision."
    )
    generated_at: Optional[datetime] = None
