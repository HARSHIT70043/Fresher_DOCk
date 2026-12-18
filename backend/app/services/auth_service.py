from typing import Any, Dict
from fastapi import HTTPException, status

from app.config.security import create_access_token, hash_password, verify_password
from app.models.user_model import new_user_document
from app.repositories.user_repository import UserRepository
from app.schemas.auth_schema import LoginRequest, RegisterRequest


class AuthService:
    """Authentication and user account service."""

    def __init__(self, user_repo: UserRepository | None = None) -> None:
        self.user_repo = user_repo or UserRepository()

    @staticmethod
    def _sanitize_user(user: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "target_role": user.get("target_role", ""),
            "created_at": user.get("created_at"),
        }

    def register(self, payload: RegisterRequest) -> Dict[str, Any]:
        existing = self.user_repo.get_by_email(payload.email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )
        doc = new_user_document(
            name=payload.name,
            email=payload.email,
            password_hash=hash_password(payload.password),
            target_role=payload.target_role,
        )
        created = self.user_repo.insert(doc)
        token = create_access_token(created["id"], {"email": created["email"]})
        return {
            "user": self._sanitize_user(created),
            "token": token,
        }

    def login(self, payload: LoginRequest) -> Dict[str, Any]:
        user = self.user_repo.get_by_email(payload.email)
        if not user or not verify_password(payload.password, user.get("password_hash", "")):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
        token = create_access_token(user["id"], {"email": user["email"]})
        return {
            "user": self._sanitize_user(user),
            "token": token,
        }
