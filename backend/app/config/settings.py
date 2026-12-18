from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    MONGODB_URI: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "job_dock"

    JWT_SECRET_KEY: str = "dev-only-insecure-secret-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 10080

    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"
    GROQ_BASE_URL: str = "https://api.groq.com/openai/v1"
    GROQ_TIMEOUT_SECONDS: int = 45

    PINECONE_API_KEY: str = ""
    PINECONE_INDEX_NAME: str = "resume-embeddings"
    PINECONE_CLOUD: str = "aws"
    PINECONE_REGION: str = "us-east-1"

    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"
    EMBEDDING_DIMENSION: int = 384
    EMBEDDING_PROVIDER: str = "huggingface"  # huggingface | openai_compatible | hash_fallback
    EMBEDDING_API_KEY: str = ""
    EMBEDDING_BASE_URL: str = ""

    RETRIEVAL_TOP_K: int = 5
    RETRIEVAL_SCORE_THRESHOLD: float = 0.2

    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""

    FRONTEND_URL: str = "http://localhost:5173"
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: str = "lax"
    ENVIRONMENT: str = "development"

    MAX_UPLOAD_BYTES: int = 5 * 1024 * 1024  # 5 MB
    RATE_LIMIT_DEFAULT: str = "120/minute"
    RATE_LIMIT_AI: str = "30/minute"

    ADZUNA_APP_ID: str = ""
    ADZUNA_APP_KEY: str = ""
    JOB_CACHE_TTL_SECONDS: int = 600

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
