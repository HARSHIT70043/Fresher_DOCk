from typing import Any, Dict, List, Optional

from langchain_core.documents import Document

from app.config.settings import Settings, get_settings
from app.rag.retriever import ResumeRetriever, format_retrieved_documents
from app.services.pinecone_service import PineconeService


class RetrievalService:
    """Coordinates semantic context retrieval from Pinecone for interviews."""

    def __init__(
        self,
        pinecone_service: Optional[PineconeService] = None,
        settings: Optional[Settings] = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.pinecone_service = pinecone_service or PineconeService(settings=self.settings)

    def get_retriever(
        self,
        user_id: str,
        resume_id: str,
        top_k: Optional[int] = None,
        section: Optional[str] = None,
    ) -> ResumeRetriever:
        return ResumeRetriever(
            user_id=user_id,
            resume_id=resume_id,
            vector_service=self.pinecone_service,
            top_k=top_k or self.settings.RETRIEVAL_TOP_K,
            score_threshold=self.settings.RETRIEVAL_SCORE_THRESHOLD,
            section=section,
        )

    def retrieve_context(
        self,
        user_id: str,
        resume_id: str,
        query: str,
        top_k: Optional[int] = None,
        section: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Retrieve relevant resume documents and formatted context text."""
        retriever = self.get_retriever(
            user_id=user_id,
            resume_id=resume_id,
            top_k=top_k,
            section=section,
        )
        docs: List[Document] = retriever.invoke(query)
        sections = list(dict.fromkeys(d.metadata.get("section", "general") for d in docs))
        return {
            "documents": docs,
            "context_text": format_retrieved_documents(docs),
            "sections": sections,
        }
