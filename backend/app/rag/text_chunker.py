from typing import Any, Dict, List
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter


class ResumeChunker:
    """Section-aware resume chunker built on LangChain RecursiveCharacterTextSplitter."""

    def __init__(self, chunk_size: int = 550, chunk_overlap: int = 80) -> None:
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self._splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            separators=["\n\n", "\n", ". ", ", ", " ", ""],
        )

    def chunk_sections(
        self,
        sections: List[Dict[str, str]],
        user_id: str,
        resume_id: str,
    ) -> List[Document]:
        """Chunk each resume section independently to preserve section boundaries and attach metadata."""
        documents: List[Document] = []
        chunk_index = 0

        for section_item in sections:
            section_name = section_item.get("section", "general")
            project_name = section_item.get("project_name", "")
            content = (section_item.get("content") or "").strip()
            if not content:
                continue

            # Keep concise sections whole; split only if exceeding chunk_size
            if len(content) <= self.chunk_size:
                split_texts = [content]
            else:
                split_texts = self._splitter.split_text(content)

            for text in split_texts:
                cleaned = text.strip()
                if not cleaned:
                    continue
                metadata: Dict[str, Any] = {
                    "user_id": user_id,
                    "resume_id": resume_id,
                    "section": section_name,
                    "project_name": project_name,
                    "chunk_index": chunk_index,
                    "source": "resume",
                }
                documents.append(Document(page_content=cleaned, metadata=metadata))
                chunk_index += 1

        return documents
