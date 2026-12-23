from typing import Any, Dict
from fastapi import APIRouter, Depends, Request, Response

from app.config.security import get_current_user, get_current_user_id, limiter
from app.controllers.auth_controller import AuthController
from app.schemas.auth_schema import (
    AuthResponse,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    UserResponse,
)
from app.services.auth_service import AuthService

router = APIRouter(prefix="/api/auth", tags=["Auth"])
controller = AuthController()


@router.post("/register", response_model=AuthResponse)
@limiter.limit("15/minute")
def register(request: Request, payload: RegisterRequest, response: Response):
    return controller.register(payload=payload, response=response)


@router.post("/login", response_model=AuthResponse)
@limiter.limit("20/minute")
def login(request: Request, payload: LoginRequest, response: Response):
    return controller.login(payload=payload, response=response)


@router.post("/logout")
def logout(response: Response):
    return controller.logout(response=response)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: Dict[str, Any] = Depends(get_current_user)):
    return AuthService.sanitize_user(current_user)


@router.put("/profile", response_model=UserResponse)
def update_profile(
    payload: ProfileUpdateRequest,
    user_id: str = Depends(get_current_user_id),
):
    return controller.update_profile(user_id=user_id, payload=payload)


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    user_id: str = Depends(get_current_user_id),
):
    return controller.change_password(user_id=user_id, payload=payload)


@router.post("/forgot-password")
@limiter.limit("10/minute")
def forgot_password(request: Request, payload: ForgotPasswordRequest):
    return controller.forgot_password(payload=payload)
