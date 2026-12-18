from typing import Any, Dict, List, Optional
from bson import ObjectId
from pymongo.collection import Collection
from pymongo.database import Database

from app.config.database import get_database


def serialize_document(doc: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """Convert MongoDB document _id to string id."""
    if doc is None:
        return None
    result = dict(doc)
    raw_id = result.pop("_id", None)
    if raw_id is not None:
        result["id"] = str(raw_id)
    return result


def parse_object_id(value: str) -> Optional[ObjectId]:
    """Safely parse a string into a BSON ObjectId."""
    if not value or not ObjectId.is_valid(value):
        return None
    return ObjectId(value)


class BaseRepository:
    """Shared MongoDB repository helper with user-scoped ownership queries."""

    collection_name: str = ""

    def __init__(self, db: Optional[Database] = None) -> None:
        self._db = db

    @property
    def db(self) -> Database:
        return self._db if self._db is not None else get_database()

    @property
    def collection(self) -> Collection:
        return self.db[self.collection_name]

    def insert(self, document: Dict[str, Any]) -> Dict[str, Any]:
        result = self.collection.insert_one(document)
        created = self.collection.find_one({"_id": result.inserted_id})
        return serialize_document(created) or {}

    def get_by_id(self, doc_id: str) -> Optional[Dict[str, Any]]:
        oid = parse_object_id(doc_id)
        if oid is None:
            return None
        return serialize_document(self.collection.find_one({"_id": oid}))

    def get_owned_by_id(self, doc_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        oid = parse_object_id(doc_id)
        if oid is None:
            return None
        return serialize_document(
            self.collection.find_one({"_id": oid, "user_id": user_id})
        )

    def list_by_user(
        self,
        user_id: str,
        sort_field: str = "created_at",
        limit: int = 100,
    ) -> List[Dict[str, Any]]:
        cursor = (
            self.collection.find({"user_id": user_id})
            .sort(sort_field, -1)
            .limit(limit)
        )
        return [serialize_document(doc) for doc in cursor if doc is not None]

    def update_owned(
        self,
        doc_id: str,
        user_id: str,
        updates: Dict[str, Any],
    ) -> Optional[Dict[str, Any]]:
        oid = parse_object_id(doc_id)
        if oid is None:
            return None
        self.collection.update_one(
            {"_id": oid, "user_id": user_id},
            {"$set": updates},
        )
        return self.get_owned_by_id(doc_id, user_id)

    def delete_owned(self, doc_id: str, user_id: str) -> bool:
        oid = parse_object_id(doc_id)
        if oid is None:
            return False
        result = self.collection.delete_one({"_id": oid, "user_id": user_id})
        return result.deleted_count > 0
