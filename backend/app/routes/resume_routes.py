from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.config.security import get_current_user_id
from app.controllers.resume_controller import ResumeController
from app.schemas.resume_schema import (
    ResumeCreateRequest,
    ResumeResponse,
    ResumeUpdateRequest,
)

router = APIRouter(prefix="/api/resumes", tags=["Resumes"])
controller = ResumeController()


@router.post("", response_model=ResumeResponse)
def create_resume(
    payload: ResumeCreateRequest,
    user_id: str = Depends(get_current_user_id),
):
    return controller.create(user_id=user_id, payload=payload)


@router.post("/upload", response_model=ResumeResponse)
async def upload_resume(
    file: UploadFile = File(...),
    title: Optional[str] = Form(default=None),
    user_id: str = Depends(get_current_user_id),
):
    return await controller.upload(user_id=user_id, file=file, title=title)


@router.get("", response_model=List[ResumeResponse])
def list_resumes(user_id: str = Depends(get_current_user_id)):
    return controller.list_all(user_id=user_id)


@router.get("/{resume_id}", response_model=ResumeResponse)
def get_resume(resume_id: str, user_id: str = Depends(get_current_user_id)):
    return controller.get_one(user_id=user_id, resume_id=resume_id)


@router.put("/{resume_id}", response_model=ResumeResponse)
def update_resume(
    resume_id: str,
    payload: ResumeUpdateRequest,
    user_id: str = Depends(get_current_user_id),
):
    return controller.update(user_id=user_id, resume_id=resume_id, payload=payload)


@router.delete("/{resume_id}")
def delete_resume(resume_id: str, user_id: str = Depends(get_current_user_id)):
    return controller.delete(user_id=user_id, resume_id=resume_id)


@router.get("/{resume_id}/pdf")
def download_resume_pdf(resume_id: str, user_id: str = Depends(get_current_user_id)):
    return controller.download_pdf(user_id=user_id, resume_id=resume_id)
