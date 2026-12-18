from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class EvaluationResult(BaseModel):
    score: float = Field(..., ge=0.0, le=10.0)
    technical_accuracy: float = Field(..., ge=0.0, le=10.0)
    conceptual_understanding: float = Field(..., ge=0.0, le=10.0)
    communication: float = Field(..., ge=0.0, le=10.0)
    depth: float = Field(..., ge=0.0, le=10.0)
    relevance: float = Field(default=0.0, ge=0.0, le=10.0)
    problem_solving: float = Field(default=0.0, ge=0.0, le=10.0)
    verdict: str = Field(default="partially_correct")
    strengths: List[str] = Field(default_factory=list)
    weaknesses: List[str] = Field(default_factory=list)
    missing_points: List[str] = Field(default_factory=list)
    suggestions: List[str] = Field(default_factory=list)
    ideal_answer: str = Field(default="")
    follow_up_recommended: bool = Field(default=True)
    disclaimer: str = Field(
        default="AI evaluation provides structured practice feedback and is not an objectively validated hiring decision."
    )


class QuestionEvaluationRecord(BaseModel):
    question_number: int
    topic: str
    question_text: str
    answer_text: str
    evaluation: EvaluationResult
    evaluated_at: Optional[datetime] = None
