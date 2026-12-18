from typing import Any, Dict
from fastapi import Response

from app.config.security import clear_auth_cookie, set_auth_cookie
from app.schemas.auth_schema import LoginRequest, RegisterRequest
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
