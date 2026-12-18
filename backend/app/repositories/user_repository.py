from typing import Any, Dict, Optional
from app.repositories.base_repository import BaseRepository, serialize_document


class UserRepository(BaseRepository):
    """Repository for users collection."""

    collection_name = "users"

    def get_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        doc = self.collection.find_one({"email": email.strip().lower()})
        return serialize_document(doc)
