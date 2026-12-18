from typing import Any, Dict
from fastapi import APIRouter, Depends, Request, Response

from app.config.security import get_current_user, limiter
from app.controllers.auth_controller import AuthController
from app.schemas.auth_schema import AuthResponse, LoginRequest, RegisterRequest, UserResponse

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
    return {
        "id": current_user["id"],
        "name": current_user["name"],
        "email": current_user["email"],
        "target_role": current_user.get("target_role", ""),
        "created_at": current_user.get("created_at"),
    }
