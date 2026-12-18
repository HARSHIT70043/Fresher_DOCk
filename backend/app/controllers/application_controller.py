from typing import Any, Dict, List, Optional
from app.schemas.application_schema import ApplicationCreateRequest, ApplicationUpdateRequest
from app.services.application_service import ApplicationService


class ApplicationController:
    def __init__(self, service: Optional[ApplicationService] = None) -> None:
        self.service = service or ApplicationService()

    def list_all(self, user_id: str) -> List[Dict[str, Any]]:
        return self.service.list_applications(user_id=user_id)

    def create(self, user_id: str, payload: ApplicationCreateRequest) -> Dict[str, Any]:
        return self.service.create_application(user_id=user_id, payload=payload)

    def update(
        self, user_id: str, application_id: str, payload: ApplicationUpdateRequest
    ) -> Dict[str, Any]:
        return self.service.update_application(
            user_id=user_id, application_id=application_id, payload=payload
        )

    def delete(self, user_id: str, application_id: str) -> Dict[str, str]:
        self.service.delete_application(user_id=user_id, application_id=application_id)
        return {"message": "Application deleted."}
