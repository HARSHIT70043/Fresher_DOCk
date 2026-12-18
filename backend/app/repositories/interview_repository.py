from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.repositories.base_repository import BaseRepository, parse_object_id, serialize_document


class InterviewRepository(BaseRepository):
    """Repository for interview_sessions collection."""

    collection_name = "interview_sessions"

    def list_sessions_for_user(self, user_id: str, limit: int = 50) -> List[Dict[str, Any]]:
        return self.list_by_user(user_id=user_id, sort_field="created_at", limit=limit)

    def append_question(
        self,
        session_id: str,
        user_id: str,
        question_entry: Dict[str, Any],
        current_topic: str,
    ) -> Optional[Dict[str, Any]]:
        oid = parse_object_id(session_id)
        if oid is None:
            return None
        now = datetime.now(timezone.utc)
        self.collection.update_one(
            {"_id": oid, "user_id": user_id},
            {
                "$push": {"questions": question_entry},
                "$addToSet": {"topics_covered": current_topic},
                "$set": {
                    "current_topic": current_topic,
                    "current_question_index": question_entry["question_number"] - 1,
                    "updated_at": now,
                },
            },
        )
        return self.get_owned_by_id(session_id, user_id)

    def append_answer_and_evaluation(
        self,
        session_id: str,
        user_id: str,
        answer_entry: Dict[str, Any],
        evaluation_entry: Dict[str, Any],
        overall_score: float,
        elapsed_seconds: Optional[int] = None,
    ) -> Optional[Dict[str, Any]]:
        oid = parse_object_id(session_id)
        if oid is None:
            return None
        now = datetime.now(timezone.utc)
        set_fields: Dict[str, Any] = {
            "overall_score": overall_score,
            "updated_at": now,
        }
        if elapsed_seconds is not None:
            set_fields["elapsed_seconds"] = elapsed_seconds

        self.collection.update_one(
            {"_id": oid, "user_id": user_id},
            {
                "$push": {
                    "answers": answer_entry,
                    "evaluations": evaluation_entry,
                },
                "$set": set_fields,
            },
        )
        return self.get_owned_by_id(session_id, user_id)

    def complete_session(
        self,
        session_id: str,
        user_id: str,
        overall_score: float,
        report: Dict[str, Any],
        elapsed_seconds: Optional[int] = None,
    ) -> Optional[Dict[str, Any]]:
        oid = parse_object_id(session_id)
        if oid is None:
            return None
        now = datetime.now(timezone.utc)
        set_fields: Dict[str, Any] = {
            "status": "completed",
            "end_time": now,
            "overall_score": overall_score,
            "report": report,
            "updated_at": now,
        }
        if elapsed_seconds is not None:
            set_fields["elapsed_seconds"] = elapsed_seconds
        self.collection.update_one(
            {"_id": oid, "user_id": user_id},
            {"$set": set_fields},
        )
        return self.get_owned_by_id(session_id, user_id)

    def get_history_summary(self, user_id: str, limit: int = 50) -> List[Dict[str, Any]]:
        cursor = (
            self.collection.find(
                {"user_id": user_id},
                {
                    "questions": 0,
                    "answers": 0,
                    "evaluations": 0,
                    "job_description": 0,
                },
            )
            .sort("created_at", -1)
            .limit(limit)
        )
        return [serialize_document(doc) for doc in cursor if doc is not None]
