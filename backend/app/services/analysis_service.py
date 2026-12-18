from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status

from app.models.analysis_model import new_analysis_document
from app.rag.chains import LLMServiceError, ResumeAnalyzerChain
from app.repositories.analysis_repository import AnalysisRepository
from app.repositories.resume_repository import ResumeRepository
from app.schemas.analysis_schema import AnalyzeResumeRequest
from app.services.resume_processing_service import ResumeProcessingService


class AnalysisService:
    """AI Resume Analyzer & Improvement service backed by LangChain + Groq."""

    def __init__(
        self,
        analysis_repo: Optional[AnalysisRepository] = None,
        resume_repo: Optional[ResumeRepository] = None,
        processing_service: Optional[ResumeProcessingService] = None,
        analyzer_chain: Optional[ResumeAnalyzerChain] = None,
    ) -> None:
        self.analysis_repo = analysis_repo or AnalysisRepository()
        self.resume_repo = resume_repo or ResumeRepository()
        self.processing_service = processing_service or ResumeProcessingService(
            resume_repo=self.resume_repo
        )
        self.analyzer_chain = analyzer_chain or ResumeAnalyzerChain()

    def analyze_resume(self, user_id: str, payload: AnalyzeResumeRequest) -> Dict[str, Any]:
        resume = self.resume_repo.get_owned_by_id(payload.resume_id, user_id)
        if not resume:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Resume not found.",
            )
        resume_text = self.processing_service.build_plain_resume_text(resume)
        if not resume_text.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Selected resume has no content to analyze.",
            )
        try:
            result = self.analyzer_chain.analyze(
                job_title=payload.job_title,
                job_description=payload.job_description,
                resume_text=resume_text,
            )
        except LLMServiceError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=str(exc),
            ) from exc

        doc = new_analysis_document(
            user_id=user_id,
            resume_id=payload.resume_id,
            job_id=payload.job_id,
            job_title=payload.job_title,
            job_description=payload.job_description,
            match_score=result["match_score"],
            matched_skills=result["matched_skills"],
            missing_skills=result["missing_skills"],
            strengths=result["strengths"],
            improvements=result["improvements"],
            rewritten_bullets=result["rewritten_bullets"],
            summary=result["summary"],
        )
        return self.analysis_repo.insert(doc)

    def list_analyses(self, user_id: str) -> List[Dict[str, Any]]:
        return self.analysis_repo.list_by_user(user_id=user_id, sort_field="created_at")
