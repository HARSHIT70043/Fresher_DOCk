from typing import Any, Dict, List, Optional
from fastapi import HTTPException, Response, UploadFile, status

from app.config.settings import get_settings
from app.schemas.resume_schema import ResumeCreateRequest, ResumeUpdateRequest
from app.services.pdf_service import PdfService
from app.services.resume_service import ResumeService


class ResumeController:
    def __init__(
        self,
        service: Optional[ResumeService] = None,
        pdf_service: Optional[PdfService] = None,
    ) -> None:
        self.service = service or ResumeService()
        self.pdf_service = pdf_service or PdfService()

    def create(self, user_id: str, payload: ResumeCreateRequest) -> Dict[str, Any]:
        return self.service.create_resume(user_id=user_id, payload=payload)

    async def upload(
        self,
        user_id: str,
        file: UploadFile,
        title: Optional[str] = None,
    ) -> Dict[str, Any]:
        filename = file.filename or ""
        if not filename.lower().endswith((".pdf", ".docx")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only PDF and DOCX files are supported.",
            )
        settings = get_settings()
        content = await file.read()
        if not content:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty.",
            )
        if len(content) > settings.MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="Resume file exceeds maximum allowed size of 5 MB.",
            )
        return self.service.upload_resume_file(
            user_id=user_id,
            filename=filename,
            file_bytes=content,
            title=title,
        )

    def list_all(self, user_id: str) -> List[Dict[str, Any]]:
        return self.service.list_resumes(user_id=user_id)

    def get_one(self, user_id: str, resume_id: str) -> Dict[str, Any]:
        return self.service.get_resume(user_id=user_id, resume_id=resume_id)

    def update(
        self, user_id: str, resume_id: str, payload: ResumeUpdateRequest
    ) -> Dict[str, Any]:
        return self.service.update_resume(
            user_id=user_id, resume_id=resume_id, payload=payload
        )

    def delete(self, user_id: str, resume_id: str) -> Dict[str, str]:
        self.service.delete_resume(user_id=user_id, resume_id=resume_id)
        return {"message": "Resume deleted successfully."}

    def download_pdf(self, user_id: str, resume_id: str) -> Response:
        resume = self.service.get_resume(user_id=user_id, resume_id=resume_id)
        pdf_bytes = self.pdf_service.generate_resume_pdf(resume)
        safe_title = "".join(
            ch if ch.isalnum() or ch in ("-", "_") else "_"
            for ch in resume.get("title", "resume")
        )
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{safe_title}.pdf"'
            },
        )
