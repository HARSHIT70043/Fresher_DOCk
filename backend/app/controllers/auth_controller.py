from typing import Any, Dict
from fastapi import Response

from app.config.security import clear_auth_cookie, set_auth_cookie
from app.schemas.auth_schema import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
)
from app.services.auth_service import AuthService


class AuthController:
    def __init__(self, service: AuthService | None = None) -> None:
        self.service = service or AuthService()

    def register(self, payload: RegisterRequest, response: Response) -> Dict[str, Any]:
        result = self.service.register(payload)
        set_auth_cookie(response, result["token"])
        return {"user": result["user"], "message": "Registration successful."}

    def login(self, payload: LoginRequest, response: Response) -> Dict[str, Any]:
        result = self.service.login(payload)
        set_auth_cookie(response, result["token"])
        return {"user": result["user"], "message": "Login successful."}

    def logout(self, response: Response) -> Dict[str, str]:
        clear_auth_cookie(response)
        return {"message": "Logged out successfully."}

    def update_profile(
        self, user_id: str, payload: ProfileUpdateRequest
    ) -> Dict[str, Any]:
        return self.service.update_profile(user_id=user_id, payload=payload)

    def change_password(
        self, user_id: str, payload: ChangePasswordRequest
    ) -> Dict[str, str]:
        return self.service.change_password(user_id=user_id, payload=payload)

    def forgot_password(self, payload: ForgotPasswordRequest) -> Dict[str, str]:
        return self.service.request_password_reset(payload=payload)
