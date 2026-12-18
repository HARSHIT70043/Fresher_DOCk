from typing import Any, Dict, List
from app.repositories.base_repository import BaseRepository, serialize_document


class JobRepository(BaseRepository):
    """Repository for jobs collection."""

    collection_name = "jobs"

    def list_accessible(self, user_id: str, limit: int = 100) -> List[Dict[str, Any]]:
        """List user-created jobs and shared seeded jobs."""
        cursor = (
            self.collection.find(
                {"$or": [{"user_id": user_id}, {"is_seeded": True}]}
            )
            .sort("created_at", -1)
            .limit(limit)
        )
        return [serialize_document(doc) for doc in cursor if doc is not None]

    def count_seeded(self) -> int:
        return self.collection.count_documents({"is_seeded": True})
