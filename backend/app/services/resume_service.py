from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status

from app.config.logging import get_logger
from app.models.resume_model import new_resume_document
from app.rag.document_loader import ResumeDocumentLoader, ResumeTextProcessor
from app.repositories.resume_repository import ResumeRepository
from app.schemas.resume_schema import ResumeCreateRequest, ResumeUpdateRequest
from app.services.resume_processing_service import ResumeProcessingService

logger = get_logger(__name__)


class ResumeService:
    """Service for Resume Builder CRUD, file uploads, and vector synchronization."""

    def __init__(
        self,
        resume_repo: Optional[ResumeRepository] = None,
        processing_service: Optional[ResumeProcessingService] = None,
        document_loader: Optional[ResumeDocumentLoader] = None,
    ) -> None:
        self.resume_repo = resume_repo or ResumeRepository()
        self.processing_service = processing_service or ResumeProcessingService(
            resume_repo=self.resume_repo
        )
        self.document_loader = document_loader or ResumeDocumentLoader()

    def create_resume(self, user_id: str, payload: ResumeCreateRequest) -> Dict[str, Any]:
        doc = new_resume_document(
            user_id=user_id,
            title=payload.title,
            personal_summary=payload.personal_summary,
            contact=payload.contact.model_dump(),
            technical_skills=payload.technical_skills,
            experience=[item.model_dump() for item in payload.experience],
            projects=[item.model_dump() for item in payload.projects],
            education=[item.model_dump() for item in payload.education],
            certifications=payload.certifications,
            achievements=payload.achievements,
            source_type="builder",
        )
        doc["content_hash"] = ResumeTextProcessor.compute_content_hash(doc)
        return self.resume_repo.insert(doc)

    def upload_resume_file(
        self,
        user_id: str,
        filename: str,
        file_bytes: bytes,
        title: Optional[str] = None,
    ) -> Dict[str, Any]:
        try:
            extracted = self.document_loader.extract_structured_from_file(
                file_bytes=file_bytes,
                filename=filename,
            )
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(exc),
            ) from exc

        resolved_title = (title or filename.rsplit(".", 1)[0] or "Uploaded Resume").strip()
        doc = new_resume_document(
            user_id=user_id,
            title=resolved_title[:150],
            personal_summary=extracted.get("personal_summary", ""),
            technical_skills=extracted.get("technical_skills", []),
            certifications=extracted.get("certifications", []),
            achievements=extracted.get("achievements", []),
            raw_text=extracted.get("raw_text", ""),
            source_type=extracted.get("source_type", "pdf"),
            source_filename=filename,
        )
        doc["content_hash"] = ResumeTextProcessor.compute_content_hash(doc)
        return self.resume_repo.insert(doc)

    def list_resumes(self, user_id: str) -> List[Dict[str, Any]]:
        return self.resume_repo.list_by_user(user_id=user_id, sort_field="updated_at")

    def get_resume(self, user_id: str, resume_id: str) -> Dict[str, Any]:
        resume = self.resume_repo.get_owned_by_id(resume_id, user_id)
        if not resume:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Resume not found.",
            )
        return resume

    def update_resume(
        self,
        user_id: str,
        resume_id: str,
        payload: ResumeUpdateRequest,
    ) -> Dict[str, Any]:
        existing = self.get_resume(user_id, resume_id)
        updates: Dict[str, Any] = {}
        data = payload.model_dump(exclude_unset=True)
        for key, value in data.items():
            updates[key] = value
        if not updates:
            return existing

        merged = {**existing, **updates}
        new_hash = ResumeTextProcessor.compute_content_hash(merged)
        updates["content_hash"] = new_hash
        updates["updated_at"] = datetime.now(timezone.utc)
        updated = self.resume_repo.update_owned(resume_id, user_id, updates)
        if not updated:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Resume not found.",
            )

        # Re-index automatically if resume had already been indexed in Pinecone
        if existing.get("indexed_hash") and existing.get("indexed_hash") != new_hash:
            try:
                self.processing_service.process_and_index_resume(
                    user_id=user_id,
                    resume_id=resume_id,
                    force_reindex=True,
                )
                updated = self.get_resume(user_id, resume_id)
            except Exception as exc:
                logger.warning("Re-indexing resume %s after edit failed: %s", resume_id, exc)
        return updated

    def delete_resume(self, user_id: str, resume_id: str) -> bool:
        self.get_resume(user_id, resume_id)
        try:
            self.processing_service.remove_resume_vectors(user_id=user_id, resume_id=resume_id)
        except Exception as exc:
            logger.warning("Failed to delete Pinecone vectors for resume %s: %s", resume_id, exc)
        return self.resume_repo.delete_owned(resume_id, user_id)
