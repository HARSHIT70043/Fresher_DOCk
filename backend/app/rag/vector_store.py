import time
from typing import Any, Dict, List, Optional

from langchain_core.documents import Document
from pinecone import Pinecone, ServerlessSpec

from app.config.logging import get_logger
from app.config.pinecone_config import (
    PineconeConfig,
    create_pinecone_client,
    get_pinecone_config,
)

logger = get_logger(__name__)


class PineconeVectorStore:
    """Pinecone vector store wrapper enforcing strict per-user namespace and metadata isolation."""

    def __init__(
        self,
        client: Optional[Pinecone] = None,
        index: Optional[Any] = None,
        config: Optional[PineconeConfig] = None,
    ) -> None:
        self.config = config or get_pinecone_config()
        self._client = client
        self._index = index
        self._index_ready = index is not None

    @property
    def client(self) -> Pinecone:
        if self._client is None:
            self._client = create_pinecone_client(self.config)
        return self._client

    def ensure_index(self) -> Any:
        """Ensure the Pinecone serverless index exists and return its Index handle."""
        if self._index is not None and self._index_ready:
            return self._index

        indexes = self.client.list_indexes()
        existing_names = {
            idx.name if hasattr(idx, "name") else idx["name"] for idx in indexes
        }
        if self.config.index_name not in existing_names:
            logger.info(
                "Creating Pinecone serverless index '%s' (dim=%d, metric=%s)",
                self.config.index_name,
                self.config.dimension,
                self.config.metric,
            )
            self.client.create_index(
                name=self.config.index_name,
                dimension=self.config.dimension,
                metric=self.config.metric,
                spec=ServerlessSpec(
                    cloud=self.config.cloud,
                    region=self.config.region,
                ),
            )
            # Wait briefly for index readiness
            for _ in range(30):
                desc = self.client.describe_index(self.config.index_name)
                status = desc.status if hasattr(desc, "status") else desc.get("status", {})
                ready = status.get("ready") if isinstance(status, dict) else getattr(status, "ready", False)
                if ready:
                    break
                time.sleep(1.0)

        self._index = self.client.Index(self.config.index_name)
        self._index_ready = True
        return self._index

    @staticmethod
    def _build_metadata_filter(
        user_id: str,
        resume_id: str,
        section: Optional[str] = None,
    ) -> Dict[str, Any]:
        filt: Dict[str, Any] = {
            "user_id": {"$eq": user_id},
            "resume_id": {"$eq": resume_id},
        }
        if section:
            filt["section"] = {"$eq": section}
        return filt

    @staticmethod
    def _vector_id(user_id: str, resume_id: str, chunk_index: int) -> str:
        return f"{user_id}:{resume_id}:{chunk_index}"

    def _list_resume_vector_ids(
        self, index: Any, user_id: str, resume_id: str
    ) -> List[str]:
        prefix = f"{user_id}:{resume_id}:"
        ids: List[str] = []
        try:
            for page in index.list(prefix=prefix, namespace=user_id):
                if isinstance(page, list):
                    ids.extend(str(item) for item in page)
                elif hasattr(page, "vectors"):
                    ids.extend(v.id for v in page.vectors)
                else:
                    ids.append(str(page))
        except Exception as exc:
            # Namespace may not exist yet or client mock might not implement list()
            logger.debug("Pinecone list(prefix=%s) returned: %s", prefix, exc)
        return ids

    def upsert_chunks(
        self,
        user_id: str,
        resume_id: str,
        documents: List[Document],
        vectors: List[List[float]],
    ) -> int:
        """Delete stale vectors for this resume and upsert fresh chunk vectors."""
        index = self.ensure_index()
        self.delete_by_resume(user_id=user_id, resume_id=resume_id)

        if not documents:
            return 0

        records: List[Dict[str, Any]] = []
        for idx, (doc, vector) in enumerate(zip(documents, vectors)):
            metadata = dict(doc.metadata or {})
            chunk_index = int(metadata.get("chunk_index", idx))
            payload = {
                "text": doc.page_content,
                "user_id": user_id,
                "resume_id": resume_id,
                "section": str(metadata.get("section", "general")),
                "project_name": str(metadata.get("project_name", "")),
                "chunk_index": chunk_index,
                "source": str(metadata.get("source", "resume")),
            }
            records.append(
                {
                    "id": self._vector_id(user_id, resume_id, chunk_index),
                    "values": [float(v) for v in vector],
                    "metadata": payload,
                }
            )

        # Upsert in batches of 100
        for start in range(0, len(records), 100):
            index.upsert(vectors=records[start : start + 100], namespace=user_id)
        return len(records)

    def delete_by_resume(self, user_id: str, resume_id: str) -> None:
        """Remove all vectors belonging to a specific user's resume."""
        index = self.ensure_index()
        ids = self._list_resume_vector_ids(index, user_id=user_id, resume_id=resume_id)
        if ids:
            for start in range(0, len(ids), 1000):
                index.delete(ids=ids[start : start + 1000], namespace=user_id)
            return

        # Fallback to metadata-filtered delete (supported on Serverless indexes & mocks)
        try:
            index.delete(
                filter=self._build_metadata_filter(user_id=user_id, resume_id=resume_id),
                namespace=user_id,
            )
        except Exception as exc:
            # Ignore "Namespace not found" on first-time indexing
            logger.debug("Pinecone delete_by_resume skipped/ignored: %s", exc)

    def search_similar(
        self,
        user_id: str,
        resume_id: str,
        query_vector: List[float],
        top_k: int = 5,
        score_threshold: Optional[float] = None,
        section: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Perform similarity search strictly scoped to user_id namespace and resume_id metadata."""
        index = self.ensure_index()
        owner_filter = self._build_metadata_filter(
            user_id=user_id,
            resume_id=resume_id,
            section=section,
        )

        try:
            response = index.query(
                namespace=user_id,
                vector=[float(v) for v in query_vector],
                top_k=top_k,
                filter=owner_filter,
                include_metadata=True,
            )
        except Exception as exc:
            logger.warning("Pinecone query failed: %s", exc)
            return []

        matches = getattr(response, "matches", None)
        if matches is None and isinstance(response, dict):
            matches = response.get("matches", [])

        results: List[Dict[str, Any]] = []
        for match in matches or []:
            score = float(
                getattr(match, "score", None)
                if getattr(match, "score", None) is not None
                else (match.get("score", 0.0) if isinstance(match, dict) else 0.0)
            )
            if score_threshold is not None and score < score_threshold:
                continue

            raw_meta = (
                getattr(match, "metadata", None)
                if getattr(match, "metadata", None) is not None
                else (match.get("metadata", {}) if isinstance(match, dict) else {})
            )
            payload = dict(raw_meta or {})
            # Defense-in-depth user & resume isolation check
            if payload.get("user_id") != user_id or payload.get("resume_id") != resume_id:
                continue

            results.append(
                {
                    "text": payload.get("text", ""),
                    "score": score,
                    "section": payload.get("section", "general"),
                    "project_name": payload.get("project_name", ""),
                    "chunk_index": int(payload.get("chunk_index", 0)),
                    "metadata": payload,
                }
            )
        return results

    def count_resume_vectors(self, user_id: str, resume_id: str) -> int:
        """Count indexed chunks for a specific user resume."""
        index = self.ensure_index()
        ids = self._list_resume_vector_ids(index, user_id=user_id, resume_id=resume_id)
        if ids:
            return len(ids)

        # Fallback query count for mocks or if prefix listing didn't return yet
        probe = [0.0] * self.config.dimension
        if probe:
            probe[0] = 1.0
        matches = self.search_similar(
            user_id=user_id,
            resume_id=resume_id,
            query_vector=probe,
            top_k=100,
            score_threshold=None,
        )
        return len(matches)
