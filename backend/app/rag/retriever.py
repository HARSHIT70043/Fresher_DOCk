from typing import Any, List, Optional

from langchain_core.callbacks import CallbackManagerForRetrieverRun
from langchain_core.documents import Document
from langchain_core.retrievers import BaseRetriever
from pydantic import Field


class ResumeRetriever(BaseRetriever):
    """LangChain BaseRetriever scoped strictly to one user and one resume."""

    user_id: str
    resume_id: str
    vector_service: Any = Field(exclude=True)
    top_k: int = 5
    score_threshold: Optional[float] = None
    section: Optional[str] = None

    def _get_relevant_documents(
        self,
        query: str,
        *,
        run_manager: CallbackManagerForRetrieverRun,
    ) -> List[Document]:
        hits = self.vector_service.search_resume_chunks(
            user_id=self.user_id,
            resume_id=self.resume_id,
            query=query,
            top_k=self.top_k,
            score_threshold=self.score_threshold,
            section=self.section,
        )
        return [
            Document(
                page_content=hit["text"],
                metadata={
                    "section": hit.get("section", "general"),
                    "project_name": hit.get("project_name", ""),
                    "chunk_index": hit.get("chunk_index", 0),
                    "score": hit.get("score", 0.0),
                    "user_id": self.user_id,
                    "resume_id": self.resume_id,
                },
            )
            for hit in hits
        ]


def format_retrieved_documents(docs: List[Document]) -> str:
    """Format retrieved LangChain Documents into clean context blocks for LLM prompts."""
    if not docs:
        return "No matching resume context retrieved."
    blocks: List[str] = []
    for idx, doc in enumerate(docs, start=1):
        section = doc.metadata.get("section", "general")
        project = doc.metadata.get("project_name", "")
        header = f"[Chunk {idx} | Section: {section}" + (
            f" | Project: {project}]" if project else "]"
        )
        blocks.append(f"{header}\n{doc.page_content}")
    return "\n\n".join(blocks)
