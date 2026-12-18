import hashlib
import math
import re
from typing import List, Optional

from langchain_core.embeddings import Embeddings

from app.config.logging import get_logger
from app.config.settings import Settings, get_settings

logger = get_logger(__name__)


class DeterministicFallbackEmbeddings(Embeddings):
    """Lightweight deterministic n-gram embeddings for offline or test environments."""

    def __init__(self, dimension: int = 384) -> None:
        self.dimension = dimension

    def _embed(self, text: str) -> List[float]:
        vec = [0.0] * self.dimension
        tokens = re.findall(r"[a-z0-9_+#.-]+", (text or "").lower())
        if not tokens:
            return vec
        # Unigrams + bigrams for better semantic overlap in offline fallback
        features = list(tokens) + [
            f"{tokens[i]}_{tokens[i + 1]}" for i in range(len(tokens) - 1)
        ]
        for feat in features:
            digest = hashlib.sha256(feat.encode("utf-8")).digest()
            idx = int.from_bytes(digest[:4], "big") % self.dimension
            sign = 1.0 if (digest[4] & 1) == 0 else -1.0
            vec[idx] += sign
        norm = math.sqrt(sum(v * v for v in vec)) or 1.0
        return [v / norm for v in vec]

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        return [self._embed(t) for t in texts]

    def embed_query(self, text: str) -> List[float]:
        return self._embed(text)


class EmbeddingService:
    """Configurable embedding service compatible with LangChain and Qdrant."""

    def __init__(
        self,
        settings: Optional[Settings] = None,
        embeddings_backend: Optional[Embeddings] = None,
    ) -> None:
        self.settings = settings or get_settings()
        self._backend: Optional[Embeddings] = embeddings_backend

    def _load_backend(self) -> Embeddings:
        if self._backend is not None:
            return self._backend

        provider = self.settings.EMBEDDING_PROVIDER.lower()
        if provider == "hash_fallback":
            self._backend = DeterministicFallbackEmbeddings(
                dimension=self.settings.EMBEDDING_DIMENSION
            )
            return self._backend

        if provider == "openai_compatible" and self.settings.EMBEDDING_BASE_URL:
            from langchain_openai import OpenAIEmbeddings

            self._backend = OpenAIEmbeddings(
                model=self.settings.EMBEDDING_MODEL,
                api_key=self.settings.EMBEDDING_API_KEY or "not-needed",
                base_url=self.settings.EMBEDDING_BASE_URL,
            )
            return self._backend

        # Default: local HuggingFace sentence-transformers/all-MiniLM-L6-v2
        try:
            from langchain_huggingface import HuggingFaceEmbeddings

            self._backend = HuggingFaceEmbeddings(
                model_name=self.settings.EMBEDDING_MODEL,
                model_kwargs={"device": "cpu"},
                encode_kwargs={"normalize_embeddings": True},
            )
        except Exception as exc:
            logger.warning(
                "Could not load HuggingFace embedding model '%s' (%s); "
                "falling back to deterministic local embeddings.",
                self.settings.EMBEDDING_MODEL,
                exc,
            )
            self._backend = DeterministicFallbackEmbeddings(
                dimension=self.settings.EMBEDDING_DIMENSION
            )
        return self._backend

    @property
    def langchain_embeddings(self) -> Embeddings:
        return self._load_backend()

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        """Generate vector embeddings for a batch of document chunks."""
        if not texts:
            return []
        return self._load_backend().embed_documents(texts)

    def embed_query(self, query: str) -> List[float]:
        """Generate a vector embedding for a semantic search query."""
        return self._load_backend().embed_query(query)
