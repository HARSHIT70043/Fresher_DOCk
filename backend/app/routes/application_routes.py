from typing import List
from fastapi import APIRouter, Depends

from app.config.security import get_current_user_id
from app.controllers.application_controller import ApplicationController
from app.schemas.application_schema import (
    ApplicationCreateRequest,
    ApplicationResponse,
    ApplicationUpdateRequest,
)

router = APIRouter(prefix="/api/applications", tags=["Applications"])
controller = ApplicationController()


@router.get("", response_model=List[ApplicationResponse])
def list_applications(user_id: str = Depends(get_current_user_id)):
    return controller.list_all(user_id=user_id)


@router.post("", response_model=ApplicationResponse)
def create_application(
    payload: ApplicationCreateRequest,
    user_id: str = Depends(get_current_user_id),
):
    return controller.create(user_id=user_id, payload=payload)


@router.put("/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    payload: ApplicationUpdateRequest,
    user_id: str = Depends(get_current_user_id),
):
    return controller.update(
        user_id=user_id, application_id=application_id, payload=payload
    )


@router.delete("/{application_id}")
def delete_application(
    application_id: str,
    user_id: str = Depends(get_current_user_id),
):
    return controller.delete(user_id=user_id, application_id=application_id)
