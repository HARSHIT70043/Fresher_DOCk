from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status

from app.config.logging import get_logger
from app.rag.document_loader import ResumeDocumentLoader, ResumeTextProcessor
from app.rag.text_chunker import ResumeChunker
from app.repositories.resume_repository import ResumeRepository
from app.services.pinecone_service import PineconeService

logger = get_logger(__name__)


class ResumeProcessingService:
    """Handles resume extraction, section-aware chunking, and idempotent Pinecone indexing."""

    def __init__(
        self,
        resume_repo: Optional[ResumeRepository] = None,
        pinecone_service: Optional[PineconeService] = None,
        document_loader: Optional[ResumeDocumentLoader] = None,
        chunker: Optional[ResumeChunker] = None,
    ) -> None:
        self.resume_repo = resume_repo or ResumeRepository()
        self.pinecone_service = pinecone_service or PineconeService()
        self.document_loader = document_loader or ResumeDocumentLoader()
        self.chunker = chunker or ResumeChunker()

    def process_and_index_resume(
        self,
        user_id: str,
        resume_id: str,
        force_reindex: bool = False,
    ) -> Dict[str, Any]:
        """Process a user's resume and store vector chunks in Pinecone if changed or unindexed."""
        resume = self.resume_repo.get_owned_by_id(resume_id, user_id)
        if not resume:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Resume not found.",
            )

        content_hash = resume.get("content_hash") or ResumeTextProcessor.compute_content_hash(
            resume
        )
        sections = self.document_loader.load_sections_from_resume(resume)
        section_names = list(dict.fromkeys(s["section"] for s in sections))

        # Reuse embeddings when resume content has not changed
        if (
            not force_reindex
            and resume.get("indexed_hash") == content_hash
            and resume.get("indexed_chunk_count", 0) > 0
        ):
            existing_count = self.pinecone_service.count_resume_chunks(
                user_id=user_id, resume_id=resume_id
            )
            if existing_count > 0:
                return {
                    "resume_id": resume_id,
                    "user_id": user_id,
                    "status": "indexed",
                    "reused_existing": True,
                    "chunk_count": existing_count,
                    "sections_indexed": section_names,
                }

        documents = self.chunker.chunk_sections(
            sections=sections,
            user_id=user_id,
            resume_id=resume_id,
        )
        if not documents:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Resume has no indexable content. Please add skills, projects, or experience.",
            )

        chunk_count = self.pinecone_service.index_resume_documents(
            user_id=user_id,
            resume_id=resume_id,
            documents=documents,
        )
        self.resume_repo.mark_indexed(
            resume_id=resume_id,
            user_id=user_id,
            content_hash=content_hash,
            chunk_count=chunk_count,
        )
        logger.info(
            "Indexed resume %s for user %s in Pinecone (%d chunks)",
            resume_id,
            user_id,
            chunk_count,
        )
        return {
            "resume_id": resume_id,
            "user_id": user_id,
            "status": "indexed",
            "reused_existing": False,
            "chunk_count": chunk_count,
            "sections_indexed": section_names,
        }

    def remove_resume_vectors(self, user_id: str, resume_id: str) -> None:
        self.pinecone_service.delete_resume_embeddings(user_id=user_id, resume_id=resume_id)

    def build_plain_resume_text(self, resume: Dict[str, Any]) -> str:
        """Render non-PII resume sections into a clean text block for LLM prompts."""
        sections: List[Dict[str, str]] = self.document_loader.load_sections_from_resume(resume)
        return "\n\n".join(s["content"] for s in sections if s.get("content"))
