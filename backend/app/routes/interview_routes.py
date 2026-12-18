from typing import Any, Dict, List
from fastapi import APIRouter, Body, Depends, File, Request, UploadFile

from app.config.security import get_current_user_id, limiter
from app.controllers.interview_controller import InterviewController
from app.schemas.interview_schema import (
    InterviewReportResponse,
    InterviewSessionResponse,
    NextQuestionRequest,
    PauseResumeRequest,
    ProcessResumeResponse,
    StartInterviewRequest,
    SubmitAnswerRequest,
    SubmitAnswerResponse,
)

router = APIRouter(prefix="/api/interviews", tags=["AI Mock Interviews"])
controller = InterviewController()


@router.post("/process-resume/{resume_id}", response_model=ProcessResumeResponse)
@limiter.limit("20/minute")
def process_resume(
    request: Request,
    resume_id: str,
    user_id: str = Depends(get_current_user_id),
):
    return controller.process_resume(user_id=user_id, resume_id=resume_id)


@router.post("/start", response_model=InterviewSessionResponse)
@limiter.limit("20/minute")
def start_interview(
    request: Request,
    payload: StartInterviewRequest,
    user_id: str = Depends(get_current_user_id),
):
    return controller.start_interview(user_id=user_id, payload=payload)


@router.get("/sessions", response_model=List[InterviewSessionResponse])
def list_sessions(user_id: str = Depends(get_current_user_id)):
    return controller.list_sessions(user_id=user_id)


@router.get("/sessions/{session_id}", response_model=InterviewSessionResponse)
def get_session(session_id: str, user_id: str = Depends(get_current_user_id)):
    return controller.get_session(user_id=user_id, session_id=session_id)


@router.get("/history")
def get_interview_history(
    user_id: str = Depends(get_current_user_id),
) -> List[Dict[str, Any]]:
    return controller.get_history(user_id=user_id)


@router.post("/{session_id}/answer", response_model=SubmitAnswerResponse)
@limiter.limit("30/minute")
def submit_answer(
    request: Request,
    session_id: str,
    payload: SubmitAnswerRequest,
    user_id: str = Depends(get_current_user_id),
):
    return controller.submit_answer(
        user_id=user_id, session_id=session_id, payload=payload
    )


@router.post("/{session_id}/next-question", response_model=InterviewSessionResponse)
@limiter.limit("30/minute")
def next_question(
    request: Request,
    session_id: str,
    payload: NextQuestionRequest = Body(default=NextQuestionRequest()),
    user_id: str = Depends(get_current_user_id),
):
    return controller.next_question(
        user_id=user_id, session_id=session_id, payload=payload
    )


@router.post("/{session_id}/pause", response_model=InterviewSessionResponse)
def pause_interview(
    session_id: str,
    payload: PauseResumeRequest = Body(default=PauseResumeRequest()),
    user_id: str = Depends(get_current_user_id),
):
    return controller.pause_interview(
        user_id=user_id, session_id=session_id, payload=payload
    )


@router.post("/{session_id}/resume", response_model=InterviewSessionResponse)
def resume_interview(
    session_id: str,
    user_id: str = Depends(get_current_user_id),
):
    return controller.resume_interview(user_id=user_id, session_id=session_id)


@router.post("/{session_id}/end", response_model=InterviewSessionResponse)
def end_interview(
    session_id: str,
    payload: PauseResumeRequest = Body(default=PauseResumeRequest()),
    user_id: str = Depends(get_current_user_id),
):
    return controller.end_interview(
        user_id=user_id, session_id=session_id, payload=payload
    )


@router.get("/{session_id}/report", response_model=InterviewReportResponse)
def get_report(session_id: str, user_id: str = Depends(get_current_user_id)):
    return controller.get_report(user_id=user_id, session_id=session_id)


@router.get("/{session_id}/report/pdf")
def download_report_pdf(
    session_id: str, user_id: str = Depends(get_current_user_id)
):
    return controller.download_report_pdf(user_id=user_id, session_id=session_id)


@router.post("/transcribe")
@limiter.limit("20/minute")
async def transcribe_audio(
    request: Request,
    file: UploadFile = File(...),
    user_id: str = Depends(get_current_user_id),
):
    return await controller.transcribe_audio(file=file)
