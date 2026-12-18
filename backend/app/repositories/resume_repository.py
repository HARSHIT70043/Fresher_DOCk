from datetime import datetime, timezone
from typing import Any, Dict, Optional

from app.repositories.base_repository import BaseRepository, parse_object_id


class ResumeRepository(BaseRepository):
    """Repository for resumes collection."""

    collection_name = "resumes"

    def mark_indexed(
        self,
        resume_id: str,
        user_id: str,
        content_hash: str,
        chunk_count: int,
    ) -> Optional[Dict[str, Any]]:
        oid = parse_object_id(resume_id)
        if oid is None:
            return None
        now = datetime.now(timezone.utc)
        self.collection.update_one(
            {"_id": oid, "user_id": user_id},
            {
                "$set": {
                    "indexed_hash": content_hash,
                    "indexed_chunk_count": chunk_count,
                    "last_indexed_at": now,
                    "updated_at": now,
                }
            },
        )
        return self.get_owned_by_id(resume_id, user_id)
