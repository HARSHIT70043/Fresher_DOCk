import hashlib
import io
import json
import re
from typing import Any, Dict, List, Tuple

from docx import Document as DocxDocument
from pypdf import PdfReader


SECTION_ALIASES: Dict[str, Tuple[str, ...]] = {
    "personal_summary": (
        "summary",
        "professional summary",
        "personal summary",
        "about",
        "about me",
        "objective",
        "profile",
    ),
    "technical_skills": (
        "skills",
        "technical skills",
        "core competencies",
        "technologies",
        "tech stack",
    ),
    "experience": (
        "experience",
        "work experience",
        "professional experience",
        "employment",
        "internships",
        "internship experience",
    ),
    "projects": (
        "projects",
        "personal projects",
        "academic projects",
        "key projects",
        "selected projects",
    ),
    "education": (
        "education",
        "academic background",
        "qualifications",
    ),
    "certifications": (
        "certifications",
        "certificates",
        "licenses",
        "licenses & certifications",
    ),
    "achievements": (
        "achievements",
        "awards",
        "honors",
        "accomplishments",
    ),
}


class ResumeTextProcessor:
    """Normalizes resume text, identifies sections, and computes deterministic content hashes."""

    @staticmethod
    def clean_text(text: str) -> str:
        if not text:
            return ""
        text = text.replace("\r\n", "\n").replace("\r", "\n")
        # Remove control chars except newlines and tabs
        text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)
        # Collapse multiple spaces/tabs on a single line
        lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.split("\n")]
        # Collapse >2 consecutive blank lines
        cleaned_lines: List[str] = []
        blank_streak = 0
        for line in lines:
            if not line:
                blank_streak += 1
                if blank_streak <= 1:
                    cleaned_lines.append("")
            else:
                blank_streak = 0
                cleaned_lines.append(line)
        return "\n".join(cleaned_lines).strip()

    @staticmethod
    def _match_section_heading(line: str) -> str | None:
        normalized = re.sub(r"[:\-–—|#•*]+$", "", line.strip()).strip().lower()
        if len(normalized) > 45:
            return None
        for canonical, aliases in SECTION_ALIASES.items():
            if normalized in aliases:
                return canonical
        return None

    @classmethod
    def identify_sections(cls, raw_text: str) -> Dict[str, str]:
        """Parse plain resume text into canonical resume sections."""
        cleaned = cls.clean_text(raw_text)
        if not cleaned:
            return {}

        sections: Dict[str, List[str]] = {}
        current_section = "personal_summary"

        for line in cleaned.split("\n"):
            heading = cls._match_section_heading(line)
            if heading:
                current_section = heading
                sections.setdefault(current_section, [])
                continue
            if line:
                sections.setdefault(current_section, []).append(line)

        return {
            section: "\n".join(lines).strip()
            for section, lines in sections.items()
            if "\n".join(lines).strip()
        }

    @classmethod
    def compute_content_hash(cls, resume_doc: Dict[str, Any]) -> str:
        """Compute deterministic SHA-256 hash over semantic resume fields."""
        canonical_payload = {
            "personal_summary": resume_doc.get("personal_summary", ""),
            "technical_skills": resume_doc.get("technical_skills", []),
            "experience": resume_doc.get("experience", []),
            "projects": resume_doc.get("projects", []),
            "education": resume_doc.get("education", []),
            "certifications": resume_doc.get("certifications", []),
            "achievements": resume_doc.get("achievements", []),
            "raw_text": resume_doc.get("raw_text", ""),
        }
        serialized = json.dumps(canonical_payload, sort_keys=True, default=str)
        return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


class ResumeDocumentLoader:
    """Extracts and normalizes resume content from PDF, DOCX, or structured MongoDB records."""

    def __init__(self, processor: ResumeTextProcessor | None = None) -> None:
        self.processor = processor or ResumeTextProcessor()

    def extract_from_pdf(self, file_bytes: bytes) -> str:
        """Extract normalized text from a PDF byte payload using pypdf."""
        reader = PdfReader(io.BytesIO(file_bytes))
        pages: List[str] = []
        for page in reader.pages:
            page_text = page.extract_text() or ""
            if page_text.strip():
                pages.append(page_text)
        return self.processor.clean_text("\n\n".join(pages))

    def extract_from_docx(self, file_bytes: bytes) -> str:
        """Extract normalized text from a DOCX byte payload using python-docx."""
        document = DocxDocument(io.BytesIO(file_bytes))
        parts: List[str] = []
        for para in document.paragraphs:
            if para.text.strip():
                parts.append(para.text.strip())
        for table in document.tables:
            for row in table.rows:
                row_text = " | ".join(
                    cell.text.strip() for cell in row.cells if cell.text.strip()
                )
                if row_text:
                    parts.append(row_text)
        return self.processor.clean_text("\n".join(parts))

    def extract_structured_from_file(
        self, file_bytes: bytes, filename: str
    ) -> Dict[str, Any]:
        """Extract raw text and identify semantic sections from an uploaded PDF or DOCX."""
        lower = filename.lower()
        if lower.endswith(".pdf"):
            raw_text = self.extract_from_pdf(file_bytes)
            source_type = "pdf"
        elif lower.endswith(".docx"):
            raw_text = self.extract_from_docx(file_bytes)
            source_type = "docx"
        else:
            raise ValueError("Unsupported resume file format. Only PDF and DOCX are allowed.")

        if not raw_text:
            raise ValueError("Could not extract readable text from the uploaded file.")

        sections = self.processor.identify_sections(raw_text)
        skills_text = sections.get("technical_skills", "")
        skills = [
            s.strip(" •-*")
            for s in re.split(r"[,;\n|]+", skills_text)
            if s.strip(" •-*") and len(s.strip(" •-*")) <= 60
        ]

        certifications = [
            line.strip(" •-*")
            for line in sections.get("certifications", "").split("\n")
            if line.strip(" •-*")
        ]
        achievements = [
            line.strip(" •-*")
            for line in sections.get("achievements", "").split("\n")
            if line.strip(" •-*")
        ]

        return {
            "raw_text": raw_text,
            "source_type": source_type,
            "personal_summary": sections.get("personal_summary", ""),
            "technical_skills": skills,
            "certifications": certifications,
            "achievements": achievements,
            "sections": sections,
        }

    def load_sections_from_resume(self, resume_doc: Dict[str, Any]) -> List[Dict[str, str]]:
        """Build ordered semantic sections from structured MongoDB data or raw text fallback."""
        sections: List[Dict[str, str]] = []

        summary = self.processor.clean_text(resume_doc.get("personal_summary", ""))
        if summary:
            sections.append(
                {
                    "section": "personal_summary",
                    "project_name": "",
                    "content": f"Personal Summary: {summary}",
                }
            )

        skills = resume_doc.get("technical_skills") or []
        if skills:
            sections.append(
                {
                    "section": "technical_skills",
                    "project_name": "",
                    "content": "Technical Skills: " + ", ".join(str(s) for s in skills if s),
                }
            )

        for exp in resume_doc.get("experience") or []:
            role = exp.get("role", "")
            company = exp.get("company", "")
            duration = exp.get("duration", "")
            desc = exp.get("description", "")
            highlights = exp.get("highlights") or []
            body_parts = [
                part
                for part in [
                    f"Role: {role} at {company}" if (role or company) else "",
                    f"Duration: {duration}" if duration else "",
                    desc,
                    "Highlights: " + "; ".join(highlights) if highlights else "",
                ]
                if part
            ]
            if body_parts:
                sections.append(
                    {
                        "section": "experience",
                        "project_name": company or role or "",
                        "content": self.processor.clean_text("\n".join(body_parts)),
                    }
                )

        for proj in resume_doc.get("projects") or []:
            name = proj.get("name", "Unnamed Project")
            tech_stack = proj.get("tech_stack") or []
            desc = proj.get("description", "")
            highlights = proj.get("highlights") or []
            body_parts = [
                f"Project: {name}",
                f"Tech Stack: {', '.join(tech_stack)}" if tech_stack else "",
                desc,
                "Key Highlights: " + "; ".join(highlights) if highlights else "",
            ]
            content = self.processor.clean_text("\n".join(p for p in body_parts if p))
            if content:
                sections.append(
                    {
                        "section": "projects",
                        "project_name": name,
                        "content": content,
                    }
                )

        for edu in resume_doc.get("education") or []:
            degree = edu.get("degree", "")
            field = edu.get("field_of_study", "")
            inst = edu.get("institution", "")
            duration = edu.get("duration", "")
            gpa = edu.get("gpa", "")
            edu_text = " | ".join(
                p for p in [degree, field, inst, duration, f"GPA: {gpa}" if gpa else ""] if p
            )
            if edu_text:
                sections.append(
                    {
                        "section": "education",
                        "project_name": "",
                        "content": f"Education: {edu_text}",
                    }
                )

        certs = resume_doc.get("certifications") or []
        if certs:
            sections.append(
                {
                    "section": "certifications",
                    "project_name": "",
                    "content": "Certifications: " + "; ".join(str(c) for c in certs if c),
                }
            )

        achievements = resume_doc.get("achievements") or []
        if achievements:
            sections.append(
                {
                    "section": "achievements",
                    "project_name": "",
                    "content": "Achievements: " + "; ".join(str(a) for a in achievements if a),
                }
            )

        # Fill any missing sections (such as projects/experience/education) from uploaded raw_text
        raw_text = self.processor.clean_text(resume_doc.get("raw_text", ""))
        if raw_text:
            parsed_sections = self.processor.identify_sections(raw_text)
            existing_keys = {s["section"] for s in sections}
            for sec_name, sec_text in parsed_sections.items():
                if sec_name not in existing_keys and sec_text:
                    sections.append(
                        {
                            "section": sec_name,
                            "project_name": "",
                            "content": f"{sec_name.replace('_', ' ').title()}:\n{sec_text}",
                        }
                    )

        return sections
