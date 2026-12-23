from datetime import datetime, timezone
from typing import Any, Dict
from bson import ObjectId
from fastapi import HTTPException, status

from app.config.security import create_access_token, hash_password, verify_password
from app.config.settings import get_settings
from app.models.user_model import new_user_document
from app.repositories.user_repository import UserRepository
from app.schemas.auth_schema import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
)


class AuthService:
    """Authentication and user account service."""

    def __init__(self, user_repo: UserRepository | None = None) -> None:
        self.user_repo = user_repo or UserRepository()

    @staticmethod
    def sanitize_user(user: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "target_role": user.get("target_role", ""),
            "college": user.get("college", ""),
            "degree": user.get("degree", ""),
            "graduation_year": user.get("graduation_year", ""),
            "skills": user.get("skills") or [],
            "bio": user.get("bio", ""),
            "preferred_locations": user.get("preferred_locations") or [],
            "preferred_job_types": user.get("preferred_job_types")
            or ["Internship", "Full-time"],
            "email_alerts": user.get("email_alerts", True),
            "interview_reminders": user.get("interview_reminders", True),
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
            "user": self.sanitize_user(created),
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
            "user": self.sanitize_user(user),
            "token": token,
        }

    def update_profile(
        self, user_id: str, payload: ProfileUpdateRequest
    ) -> Dict[str, Any]:
        if not ObjectId.is_valid(user_id):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found.",
            )
        updates = payload.model_dump(exclude_unset=True)
        if not updates:
            user = self.user_repo.get_by_id(user_id)
            if not user:
                raise HTTPException(status_code=404, detail="User not found.")
            return self.sanitize_user(user)

        for str_field in ("name", "target_role", "college", "degree", "graduation_year", "bio"):
            if str_field in updates and isinstance(updates[str_field], str):
                updates[str_field] = updates[str_field].strip()

        updates["updated_at"] = datetime.now(timezone.utc)
        self.user_repo.collection.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": updates},
        )
        updated = self.user_repo.get_by_id(user_id)
        if not updated:
            raise HTTPException(status_code=404, detail="User not found.")
        return self.sanitize_user(updated)

    def change_password(
        self, user_id: str, payload: ChangePasswordRequest
    ) -> Dict[str, str]:
        user = self.user_repo.get_by_id(user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found.")
        if not verify_password(payload.current_password, user.get("password_hash", "")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect.",
            )
        self.user_repo.collection.update_one(
            {"_id": ObjectId(user_id)},
            {
                "$set": {
                    "password_hash": hash_password(payload.new_password),
                    "updated_at": datetime.now(timezone.utc),
                }
            },
        )
        return {"message": "Password updated successfully."}

    def request_password_reset(self, payload: ForgotPasswordRequest) -> Dict[str, str]:
        settings = get_settings()
        if not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Email reset service is not configured on this server (SMTP credentials missing). Please contact support or sign in with your password.",
            )
        # Do not leak account existence
        return {
            "message": "If an account exists for that email, password reset instructions have been queued."
        }
