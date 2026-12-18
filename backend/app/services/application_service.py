from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status

from app.models.application_model import new_application_document
from app.repositories.application_repository import ApplicationRepository
from app.schemas.application_schema import ApplicationCreateRequest, ApplicationUpdateRequest


class ApplicationService:
    """Service for tracking job applications."""

    def __init__(self, app_repo: Optional[ApplicationRepository] = None) -> None:
        self.app_repo = app_repo or ApplicationRepository()

    def list_applications(self, user_id: str) -> List[Dict[str, Any]]:
        return self.app_repo.list_by_user(user_id=user_id, sort_field="updated_at")

    def create_application(
        self, user_id: str, payload: ApplicationCreateRequest
    ) -> Dict[str, Any]:
        doc = new_application_document(
            user_id=user_id,
            company=payload.company,
            role=payload.role,
            status=payload.status,
            job_id=payload.job_id,
            resume_id=payload.resume_id,
            location=payload.location,
            salary=payload.salary,
            notes=payload.notes,
            applied_date=payload.applied_date,
        )
        return self.app_repo.insert(doc)

    def update_application(
        self, user_id: str, application_id: str, payload: ApplicationUpdateRequest
    ) -> Dict[str, Any]:
        updates = payload.model_dump(exclude_unset=True)
        if not updates:
            existing = self.app_repo.get_owned_by_id(application_id, user_id)
            if not existing:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Application not found.",
                )
            return existing
        updates["updated_at"] = datetime.now(timezone.utc)
        updated = self.app_repo.update_owned(application_id, user_id, updates)
        if not updated:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Application not found.",
            )
        return updated

    def delete_application(self, user_id: str, application_id: str) -> bool:
        deleted = self.app_repo.delete_owned(application_id, user_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Application not found.",
            )
        return True
