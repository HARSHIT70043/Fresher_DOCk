from typing import Any, Dict, List, Optional

from langchain_core.documents import Document

from app.config.settings import Settings, get_settings
from app.rag.vector_store import PineconeVectorStore
from app.services.embedding_service import EmbeddingService


class PineconeService:
    """Service layer managing Pinecone vector operations for resume embeddings."""

    def __init__(
        self,
        vector_store: Optional[PineconeVectorStore] = None,
        embedding_service: Optional[EmbeddingService] = None,
        settings: Optional[Settings] = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.vector_store = vector_store or PineconeVectorStore()
        self.embedding_service = embedding_service or EmbeddingService(settings=self.settings)

    def index_resume_documents(
        self,
        user_id: str,
        resume_id: str,
        documents: List[Document],
    ) -> int:
        """Embed document chunks and upsert them to Pinecone for the given user & resume."""
        texts = [doc.page_content for doc in documents]
        vectors = self.embedding_service.embed_texts(texts)
        return self.vector_store.upsert_chunks(
            user_id=user_id,
            resume_id=resume_id,
            documents=documents,
            vectors=vectors,
        )

    def delete_resume_embeddings(self, user_id: str, resume_id: str) -> None:
        """Delete all Pinecone embeddings for a user's resume."""
        self.vector_store.delete_by_resume(user_id=user_id, resume_id=resume_id)

    def search_resume_chunks(
        self,
        user_id: str,
        resume_id: str,
        query: str,
        top_k: Optional[int] = None,
        score_threshold: Optional[float] = None,
        section: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Embed a query and retrieve matching resume chunks for that user & resume."""
        k = top_k if top_k is not None else self.settings.RETRIEVAL_TOP_K
        threshold = (
            score_threshold
            if score_threshold is not None
            else self.settings.RETRIEVAL_SCORE_THRESHOLD
        )
        query_vector = self.embedding_service.embed_query(query)
        results = self.vector_store.search_similar(
            user_id=user_id,
            resume_id=resume_id,
            query_vector=query_vector,
            top_k=k,
            score_threshold=threshold,
            section=section,
        )
        # If strict threshold returned nothing, retry without threshold so interview still gets best context
        if not results and threshold and threshold > 0:
            results = self.vector_store.search_similar(
                user_id=user_id,
                resume_id=resume_id,
                query_vector=query_vector,
                top_k=k,
                score_threshold=None,
                section=section,
            )
        return results

    def count_resume_chunks(self, user_id: str, resume_id: str) -> int:
        return self.vector_store.count_resume_vectors(user_id=user_id, resume_id=resume_id)
