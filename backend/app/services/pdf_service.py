import io
from typing import Any, Dict, List
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


class PdfService:
    """ReportLab PDF generator for Resumes and Post-Interview Performance Reports."""

    @staticmethod
    def _styles():
        styles = getSampleStyleSheet()
        styles.add(
            ParagraphStyle(
                name="TitleHero",
                parent=styles["Heading1"],
                fontSize=20,
                leading=24,
                textColor=colors.HexColor("#0F172A"),
                spaceAfter=6,
            )
        )
        styles.add(
            ParagraphStyle(
                name="SectionHeader",
                parent=styles["Heading2"],
                fontSize=12,
                leading=16,
                textColor=colors.HexColor("#1D4ED8"),
                spaceBefore=10,
                spaceAfter=4,
            )
        )
        styles.add(
            ParagraphStyle(
                name="BodySmall",
                parent=styles["Normal"],
                fontSize=9.5,
                leading=13.5,
                textColor=colors.HexColor("#1E293B"),
            )
        )
        styles.add(
            ParagraphStyle(
                name="Muted",
                parent=styles["Normal"],
                fontSize=8.5,
                leading=12,
                textColor=colors.HexColor("#475569"),
            )
        )
        return styles

    def generate_resume_pdf(self, resume: Dict[str, Any]) -> bytes:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            leftMargin=0.65 * inch,
            rightMargin=0.65 * inch,
            topMargin=0.6 * inch,
            bottomMargin=0.6 * inch,
        )
        styles = self._styles()
        story: List[Any] = []

        contact = resume.get("contact") or {}
        name = contact.get("full_name") or resume.get("title") or "Candidate Resume"
        story.append(Paragraph(escape(str(name)), styles["TitleHero"]))

        contact_parts = [
            contact.get("email"),
            contact.get("phone"),
            contact.get("location"),
            contact.get("linkedin"),
            contact.get("github"),
        ]
        contact_line = " | ".join(escape(str(p)) for p in contact_parts if p)
        if contact_line:
            story.append(Paragraph(contact_line, styles["Muted"]))
            story.append(Spacer(1, 8))

        if resume.get("personal_summary"):
            story.append(Paragraph("PROFESSIONAL SUMMARY", styles["SectionHeader"]))
            story.append(Paragraph(escape(resume["personal_summary"]), styles["BodySmall"]))

        if resume.get("technical_skills"):
            story.append(Paragraph("TECHNICAL SKILLS", styles["SectionHeader"]))
            skills_str = ", ".join(escape(str(s)) for s in resume["technical_skills"])
            story.append(Paragraph(skills_str, styles["BodySmall"]))

        if resume.get("experience"):
            story.append(Paragraph("EXPERIENCE", styles["SectionHeader"]))
            for exp in resume["experience"]:
                header = f"<b>{escape(exp.get('role', ''))}</b> — {escape(exp.get('company', ''))}"
                if exp.get("duration"):
                    header += f" ({escape(exp['duration'])})"
                story.append(Paragraph(header, styles["BodySmall"]))
                if exp.get("description"):
                    story.append(Paragraph(escape(exp["description"]), styles["Muted"]))
                for h in exp.get("highlights") or []:
                    story.append(Paragraph(f"• {escape(str(h))}", styles["BodySmall"]))
                story.append(Spacer(1, 4))

        if resume.get("projects"):
            story.append(Paragraph("PROJECTS", styles["SectionHeader"]))
            for proj in resume["projects"]:
                header = f"<b>{escape(proj.get('name', ''))}</b>"
                if proj.get("tech_stack"):
                    header += f" | <i>{escape(', '.join(proj['tech_stack']))}</i>"
                story.append(Paragraph(header, styles["BodySmall"]))
                if proj.get("description"):
                    story.append(Paragraph(escape(proj["description"]), styles["Muted"]))
                for h in proj.get("highlights") or []:
                    story.append(Paragraph(f"• {escape(str(h))}", styles["BodySmall"]))
                story.append(Spacer(1, 4))

        if resume.get("education"):
            story.append(Paragraph("EDUCATION", styles["SectionHeader"]))
            for edu in resume["education"]:
                line = " — ".join(
                    escape(str(x))
                    for x in [edu.get("degree"), edu.get("field_of_study"), edu.get("institution")]
                    if x
                )
                if edu.get("duration"):
                    line += f" ({escape(edu['duration'])})"
                story.append(Paragraph(line, styles["BodySmall"]))

        if resume.get("certifications"):
            story.append(Paragraph("CERTIFICATIONS", styles["SectionHeader"]))
            for cert in resume["certifications"]:
                story.append(Paragraph(f"• {escape(str(cert))}", styles["BodySmall"]))

        if resume.get("achievements"):
            story.append(Paragraph("ACHIEVEMENTS", styles["SectionHeader"]))
            for ach in resume["achievements"]:
                story.append(Paragraph(f"• {escape(str(ach))}", styles["BodySmall"]))

        if resume.get("raw_text") and not (
            resume.get("experience") or resume.get("projects")
        ):
            story.append(Paragraph("EXTRACTED RESUME CONTENT", styles["SectionHeader"]))
            for line in resume["raw_text"].split("\n"):
                if line.strip():
                    story.append(Paragraph(escape(line.strip()), styles["BodySmall"]))

        doc.build(story)
        return buffer.getvalue()

    def generate_interview_report_pdf(self, report: Dict[str, Any]) -> bytes:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            leftMargin=0.65 * inch,
            rightMargin=0.65 * inch,
            topMargin=0.6 * inch,
            bottomMargin=0.6 * inch,
        )
        styles = self._styles()
        story: List[Any] = []

        story.append(Paragraph("AI Mock Interview Performance Report", styles["TitleHero"]))
        meta = (
            f"Role: <b>{escape(str(report.get('target_role', '')))}</b> | "
            f"Mode: <b>{escape(str(report.get('mode', '')).replace('_', ' ').title())}</b> | "
            f"Difficulty: <b>{escape(str(report.get('difficulty', '')).title())}</b>"
        )
        story.append(Paragraph(meta, styles["Muted"]))
        story.append(Spacer(1, 10))

        # Summary metrics table
        score_rows = [
            ["Metric", "Score (0 - 10)"],
            ["Overall Score", f"{report.get('overall_score', 0):.1f}"],
            ["Technical Accuracy", f"{report.get('technical_accuracy', 0):.1f}"],
            ["Conceptual Understanding", f"{report.get('conceptual_understanding', 0):.1f}"],
            ["Communication Clarity", f"{report.get('communication', 0):.1f}"],
            ["Depth of Explanation", f"{report.get('depth', 0):.1f}"],
        ]
        table = Table(score_rows, colWidths=[3.2 * inch, 1.8 * inch])
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E293B")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#F8FAFC")),
                    ("PADDING", (0, 0), (-1, -1), 6),
                ]
            )
        )
        story.append(table)
        story.append(Spacer(1, 10))

        if report.get("strongest_topics"):
            story.append(Paragraph("STRONGEST TOPICS", styles["SectionHeader"]))
            story.append(
                Paragraph(
                    escape(", ".join(report["strongest_topics"])),
                    styles["BodySmall"],
                )
            )

        if report.get("weakest_topics"):
            story.append(Paragraph("AREAS FOR IMPROVEMENT", styles["SectionHeader"]))
            story.append(
                Paragraph(
                    escape(", ".join(report["weakest_topics"])),
                    styles["BodySmall"],
                )
            )

        if report.get("preparation_recommendations"):
            story.append(Paragraph("PREPARATION RECOMMENDATIONS", styles["SectionHeader"]))
            for rec in report["preparation_recommendations"]:
                story.append(Paragraph(f"• {escape(str(rec))}", styles["BodySmall"]))

        if report.get("recommended_revision_topics"):
            story.append(Paragraph("RECOMMENDED REVISION TOPICS", styles["SectionHeader"]))
            for topic in report["recommended_revision_topics"]:
                story.append(Paragraph(f"• {escape(str(topic))}", styles["BodySmall"]))

        if report.get("question_breakdown"):
            story.append(Paragraph("QUESTION-BY-QUESTION BREAKDOWN", styles["SectionHeader"]))
            for item in report["question_breakdown"]:
                q_header = (
                    f"<b>Q{item.get('question_number')}: {escape(str(item.get('topic', '')))}</b> "
                    f"(Score: {item.get('score', 0)}/10)"
                )
                story.append(Paragraph(q_header, styles["BodySmall"]))
                story.append(Paragraph(escape(str(item.get("question_text", ""))), styles["Muted"]))
                story.append(
                    Paragraph(
                        f"<i>Answer:</i> {escape(str(item.get('answer_text', '')))}",
                        styles["BodySmall"],
                    )
                )
                story.append(Spacer(1, 6))

        if report.get("disclaimer"):
            story.append(Spacer(1, 8))
            story.append(Paragraph(escape(str(report["disclaimer"])), styles["Muted"]))

        doc.build(story)
        return buffer.getvalue()
