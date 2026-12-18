from typing import Optional
import certifi
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.database import Database
from pymongo.server_api import ServerApi

from app.config.settings import get_settings
from app.config.logging import get_logger

logger = get_logger(__name__)

_client: Optional[MongoClient] = None
_db: Optional[Database] = None


def get_database() -> Database:
    """Return the active PyMongo Database instance, initializing if needed."""
    global _client, _db
    if _db is not None:
        return _db
    settings = get_settings()
    kwargs = {"serverSelectionTimeoutMS": 5000}
    if settings.MONGODB_URI.startswith("mongodb+srv://"):
        kwargs["tlsCAFile"] = certifi.where()
        kwargs["server_api"] = ServerApi("1")
    _client = MongoClient(settings.MONGODB_URI, **kwargs)
    _db = _client[settings.DATABASE_NAME]
    return _db


def set_database(db: Database) -> None:
    """Override database instance (primarily for testing)."""
    global _db
    _db = db


def ensure_indexes(db: Optional[Database] = None) -> None:
    """Create MongoDB indexes for core collections."""
    database = db or get_database()
    try:
        database["users"].create_index([("email", ASCENDING)], unique=True)
        database["resumes"].create_index([("user_id", ASCENDING), ("updated_at", DESCENDING)])
        database["jobs"].create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
        database["applications"].create_index([("user_id", ASCENDING), ("updated_at", DESCENDING)])
        database["analyses"].create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
        database["interview_sessions"].create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
        database["interview_sessions"].create_index([("user_id", ASCENDING), ("status", ASCENDING)])
    except Exception as exc:
        logger.warning("Failed to ensure MongoDB indexes: %s", exc)


def close_database() -> None:
    """Close MongoDB client connection."""
    global _client, _db
    if _client is not None:
        _client.close()
    _client = None
    _db = None
