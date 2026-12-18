from dataclasses import dataclass
from typing import Optional

from pinecone import Pinecone

from app.config.settings import get_settings


@dataclass(frozen=True)
class PineconeConfig:
    """Configuration for Pinecone vector store connection and serverless index."""

    api_key: str
    index_name: str
    dimension: int
    metric: str = "cosine"
    cloud: str = "aws"
    region: str = "us-east-1"


def get_pinecone_config() -> PineconeConfig:
    """Build PineconeConfig from application settings."""
    settings = get_settings()
    return PineconeConfig(
        api_key=settings.PINECONE_API_KEY,
        index_name=settings.PINECONE_INDEX_NAME,
        dimension=settings.EMBEDDING_DIMENSION,
        metric="cosine",
        cloud=settings.PINECONE_CLOUD,
        region=settings.PINECONE_REGION,
    )


def create_pinecone_client(config: Optional[PineconeConfig] = None) -> Pinecone:
    """Create an authenticated Pinecone client."""
    cfg = config or get_pinecone_config()
    if not cfg.api_key:
        raise RuntimeError(
            "PINECONE_API_KEY is not configured. Set a valid Pinecone API key in backend/.env."
        )
    return Pinecone(api_key=cfg.api_key)
