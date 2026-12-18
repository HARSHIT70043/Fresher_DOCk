from typing import List
from fastapi import APIRouter, Depends, Request

from app.config.security import get_current_user_id, limiter
from app.controllers.analysis_controller import AnalysisController
from app.schemas.analysis_schema import AnalysisResponse, AnalyzeResumeRequest

router = APIRouter(prefix="/api/analyses", tags=["Resume Analyzer"])
controller = AnalysisController()


@router.post("", response_model=AnalysisResponse)
@limiter.limit("20/minute")
def analyze_resume(
    request: Request,
    payload: AnalyzeResumeRequest,
    user_id: str = Depends(get_current_user_id),
):
    return controller.analyze(user_id=user_id, payload=payload)


@router.get("", response_model=List[AnalysisResponse])
def list_analyses(user_id: str = Depends(get_current_user_id)):
    return controller.list_all(user_id=user_id)
