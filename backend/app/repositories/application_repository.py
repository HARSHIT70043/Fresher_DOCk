from app.repositories.base_repository import BaseRepository


class ApplicationRepository(BaseRepository):
    """Repository for applications collection."""

    collection_name = "applications"
