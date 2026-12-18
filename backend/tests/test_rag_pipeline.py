import io
from docx import Document as DocxDocument
from pypdf import PdfWriter

from app.rag.document_loader import ResumeDocumentLoader, ResumeTextProcessor
from app.rag.text_chunker import ResumeChunker
from app.services.retrieval_service import RetrievalService


def test_docx_extraction_and_section_identification():
    doc = DocxDocument()
    doc.add_paragraph("Personal Summary")
    doc.add_paragraph("Full-stack engineer building AI and web systems.")
    doc.add_paragraph("Technical Skills")
    doc.add_paragraph("Python, FastAPI, React, MongoDB, Qdrant")
    doc.add_paragraph("Projects")
    doc.add_paragraph("Wanderlust - Built with Node.js, MongoDB, and Cloudinary.")

    buf = io.BytesIO()
    doc.save(buf)
    loader = ResumeDocumentLoader()
    extracted = loader.extract_structured_from_file(buf.getvalue(), "candidate.docx")

    assert extracted["source_type"] == "docx"
    assert "Full-stack engineer" in extracted["personal_summary"]
    assert "Python" in extracted["technical_skills"]
    assert "projects" in extracted["sections"]


def test_pdf_extraction_handles_valid_pdf_bytes():
    # Create minimal PDF with reportlab so pypdf extracts real text
    from reportlab.pdfgen import canvas

    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    c.drawString(72, 720, "Technical Skills")
    c.drawString(72, 700, "Python, LangChain, Groq, Qdrant")
    c.save()

    loader = ResumeDocumentLoader()
    text = loader.extract_from_pdf(buf.getvalue())
    assert "Technical Skills" in text
    assert "Qdrant" in text


def test_section_aware_chunking_preserves_metadata():
    loader = ResumeDocumentLoader()
    resume_doc = {
        "personal_summary": "Backend engineer specializing in FastAPI and RAG.",
        "technical_skills": ["Python", "FastAPI", "React", "MongoDB", "Qdrant"],
        "projects": [
            {
                "name": "Wanderlust",
                "tech_stack": ["Node.js", "Express", "MongoDB", "JWT", "Cloudinary"],
                "description": "Full-stack travel listing app with JWT auth and Cloudinary image uploads.",
                "highlights": ["Implemented HTTP-only cookie authentication"],
            }
        ],
        "experience": [
            {
                "company": "Acme Tech",
                "role": "Backend Intern",
                "duration": "2025",
                "description": "Optimized REST endpoints and MongoDB indexes.",
                "highlights": [],
            }
        ],
    }

    sections = loader.load_sections_from_resume(resume_doc)
    chunker = ResumeChunker(chunk_size=500, chunk_overlap=50)
    docs = chunker.chunk_sections(sections, user_id="user-1", resume_id="res-1")

    assert len(docs) >= 4
    project_docs = [d for d in docs if d.metadata["section"] == "projects"]
    assert len(project_docs) == 1
    assert project_docs[0].metadata["project_name"] == "Wanderlust"
    assert project_docs[0].metadata["user_id"] == "user-1"
    assert project_docs[0].metadata["resume_id"] == "res-1"
    assert project_docs[0].metadata["source"] == "resume"


def test_pinecone_insertion_similarity_search_and_user_isolation(memory_pinecone_service):
    loader = ResumeDocumentLoader()
    chunker = ResumeChunker()

    resume_a = {
        "technical_skills": ["React", "Node.js", "MongoDB", "JWT", "Cloudinary"],
        "projects": [
            {
                "name": "Wanderlust",
                "tech_stack": ["Node.js", "MongoDB", "JWT"],
                "description": "Implemented JWT authentication, password hashing, and Cloudinary image uploads.",
                "highlights": [],
            }
        ],
    }
    resume_b = {
        "technical_skills": ["Rust", "Kubernetes", "PostgreSQL"],
        "projects": [
            {
                "name": "KubeScheduler",
                "tech_stack": ["Rust", "Kubernetes"],
                "description": "Custom Kubernetes scheduler written in Rust.",
                "highlights": [],
            }
        ],
    }

    docs_a = chunker.chunk_sections(
        loader.load_sections_from_resume(resume_a), user_id="user-a", resume_id="res-a"
    )
    docs_b = chunker.chunk_sections(
        loader.load_sections_from_resume(resume_b), user_id="user-b", resume_id="res-b"
    )

    inserted_a = memory_pinecone_service.index_resume_documents("user-a", "res-a", docs_a)
    inserted_b = memory_pinecone_service.index_resume_documents("user-b", "res-b", docs_b)
    assert inserted_a > 0 and inserted_b > 0

    retrieval = RetrievalService(pinecone_service=memory_pinecone_service)

    # User A queries for authentication -> gets Wanderlust, NEVER Rust/Kubernetes
    res_a = retrieval.retrieve_context(
        user_id="user-a",
        resume_id="res-a",
        query="JWT authentication architecture and Cloudinary uploads",
    )
    assert "Wanderlust" in res_a["context_text"]
    assert "KubeScheduler" not in res_a["context_text"]

    # User B cannot retrieve User A's resume even if guessing User A's resume_id
    cross_tenant = retrieval.retrieve_context(
        user_id="user-b",
        resume_id="res-a",
        query="JWT authentication",
    )
    assert cross_tenant["documents"] == []

    # Deleting User A's vectors removes all chunks cleanly
    memory_pinecone_service.delete_resume_embeddings("user-a", "res-a")
    assert memory_pinecone_service.count_resume_chunks("user-a", "res-a") == 0


def test_content_hash_stability():
    doc = {"technical_skills": ["Python", "FastAPI"], "personal_summary": "Engineer"}
    h1 = ResumeTextProcessor.compute_content_hash(doc)
    h2 = ResumeTextProcessor.compute_content_hash(dict(doc))
    assert h1 == h2


def test_uploaded_resume_with_certifications_still_extracts_projects_and_experience():
    loader = ResumeDocumentLoader()
    uploaded_doc = {
        "personal_summary": "Software engineer.",
        "technical_skills": ["Python", "React"],
        "certifications": ["AWS Cloud Practitioner"],
        "achievements": ["1st Place Hackathon"],
        "raw_text": (
            "Personal Summary\nSoftware engineer.\n"
            "Technical Skills\nPython, React\n"
            "Experience\nBackend Intern at Acme Corp building FastAPI services.\n"
            "Projects\nJobDock - Built RAG interview platform with Qdrant and Groq.\n"
            "Education\nB.Tech Computer Science\n"
            "Certifications\nAWS Cloud Practitioner"
        ),
    }
    sections = loader.load_sections_from_resume(uploaded_doc)
    section_names = {s["section"] for s in sections}
    assert "experience" in section_names
    assert "projects" in section_names
    assert "education" in section_names
