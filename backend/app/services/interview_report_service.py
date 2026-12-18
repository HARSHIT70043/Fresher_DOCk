from collections import defaultdict
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.config.logging import get_logger
from app.rag.chains import InterviewReportChain, LLMServiceError
from app.services.pdf_service import PdfService

logger = get_logger(__name__)


class InterviewReportService:
    """Aggregates interview evaluation data into structured reports and ReportLab PDFs."""

    def __init__(
        self,
        report_chain: Optional[InterviewReportChain] = None,
        pdf_service: Optional[PdfService] = None,
    ) -> None:
        self.report_chain = report_chain or InterviewReportChain()
        self.pdf_service = pdf_service or PdfService()

    @staticmethod
    def _avg(values: List[float]) -> float:
        return round(sum(values) / len(values), 2) if values else 0.0

    def build_report(self, session: Dict[str, Any]) -> Dict[str, Any]:
        questions: List[Dict[str, Any]] = session.get("questions") or []
        answers: List[Dict[str, Any]] = session.get("answers") or []
        evaluations: List[Dict[str, Any]] = session.get("evaluations") or []

        answers_by_q = {a["question_number"]: a for a in answers}
        evals_by_q = {e["question_number"]: e["evaluation"] for e in evaluations}

        overall_scores: List[float] = []
        tech_scores: List[float] = []
        concept_scores: List[float] = []
        comm_scores: List[float] = []
        depth_scores: List[float] = []
        topic_buckets: Dict[str, List[float]] = defaultdict(list)
        missing_concepts: List[str] = []
        question_breakdown: List[Dict[str, Any]] = []
        correct_count = 0
        improve_count = 0

        for q in questions:
            q_num = q["question_number"]
            topic = q.get("topic") or "General"
            ans = answers_by_q.get(q_num)
            ev = evals_by_q.get(q_num)
            if not ev:
                continue

            score = float(ev.get("score", 0.0))
            overall_scores.append(score)
            tech_scores.append(float(ev.get("technical_accuracy", 0.0)))
            concept_scores.append(float(ev.get("conceptual_understanding", 0.0)))
            comm_scores.append(float(ev.get("communication", 0.0)))
            depth_scores.append(float(ev.get("depth", 0.0)))
            topic_buckets[topic].append(score)

            if score >= 7.0:
                correct_count += 1
            else:
                improve_count += 1

            for mp in ev.get("missing_points") or []:
                if mp not in missing_concepts:
                    missing_concepts.append(mp)

            question_breakdown.append(
                {
                    "question_number": q_num,
                    "topic": topic,
                    "difficulty": q.get("difficulty", session.get("difficulty")),
                    "is_follow_up": q.get("is_follow_up", False),
                    "question_text": q.get("question_text", ""),
                    "answer_text": ans.get("answer_text", "") if ans else "",
                    "score": score,
                    "verdict": ev.get("verdict", "partially_correct"),
                    "strengths": ev.get("strengths", []),
                    "weaknesses": ev.get("weaknesses", []),
                    "missing_points": ev.get("missing_points", []),
                    "suggestions": ev.get("suggestions", []),
                    "ideal_answer": ev.get("ideal_answer", ""),
                }
            )

        topic_scores = [
            {
                "topic": topic,
                "average_score": self._avg(scores),
                "question_count": len(scores),
            }
            for topic, scores in topic_buckets.items()
        ]
        topic_scores.sort(key=lambda item: item["average_score"], reverse=True)

        strongest_topics = [
            t["topic"] for t in topic_scores if t["average_score"] >= 7.0
        ][:3]
        if not strongest_topics and topic_scores:
            strongest_topics = [topic_scores[0]["topic"]]

        weakest_topics = [
            t["topic"] for t in reversed(topic_scores) if t["average_score"] < 7.0
        ][:3]

        overall_score = self._avg(overall_scores)
        breakdown_summary = "\n".join(
            f"Q{item['question_number']} ({item['topic']}): {item['score']}/10 - {item['verdict']}"
            for item in question_breakdown
        ) or "No evaluated answers."

        recommendations: Dict[str, List[str]] = {
            "preparation_recommendations": [],
            "recommended_revision_topics": weakest_topics or ["Core Fundamentals"],
            "suggested_practice_questions": [],
        }

        if question_breakdown:
            try:
                recommendations = self.report_chain.generate_recommendations(
                    target_role=session.get("target_role", ""),
                    mode=session.get("mode", "resume"),
                    difficulty=session.get("difficulty", "intermediate"),
                    overall_score=overall_score,
                    strongest_topics=strongest_topics,
                    weakest_topics=weakest_topics,
                    missing_concepts=missing_concepts[:10],
                    breakdown_summary=breakdown_summary,
                )
            except LLMServiceError as exc:
                logger.warning("LLM report recommendations fallback used: %s", exc)
                recommendations = {
                    "preparation_recommendations": [
                        f"Review core concepts in {t} with concrete project examples."
                        for t in (weakest_topics or [session.get("target_role", "your target role")])
                    ],
                    "recommended_revision_topics": weakest_topics or ["System Design & Core Concepts"],
                    "suggested_practice_questions": [
                        f"Explain a real production trade-off you handled in {t}."
                        for t in (weakest_topics or strongest_topics or ["your primary project"])
                    ],
                }

        return {
            "session_id": session["id"],
            "user_id": session["user_id"],
            "resume_id": session["resume_id"],
            "resume_title": session.get("resume_title", ""),
            "mode": session.get("mode", "resume"),
            "target_role": session.get("target_role", ""),
            "difficulty": session.get("difficulty", "intermediate"),
            "overall_score": overall_score,
            "technical_accuracy": self._avg(tech_scores),
            "conceptual_understanding": self._avg(concept_scores),
            "communication": self._avg(comm_scores),
            "depth": self._avg(depth_scores),
            "strongest_topics": strongest_topics,
            "weakest_topics": weakest_topics,
            "questions_answered_correctly": correct_count,
            "questions_requiring_improvement": improve_count,
            "missing_concepts": missing_concepts[:15],
            "preparation_recommendations": recommendations.get(
                "preparation_recommendations", []
            ),
            "recommended_revision_topics": recommendations.get(
                "recommended_revision_topics", []
            ),
            "suggested_practice_questions": recommendations.get(
                "suggested_practice_questions", []
            ),
            "topic_scores": topic_scores,
            "question_breakdown": question_breakdown,
            "disclaimer": (
                "This AI mock interview report provides structured practice feedback only "
                "and is not an objectively validated hiring decision."
            ),
            "generated_at": datetime.now(timezone.utc),
        }

    def generate_pdf(self, report: Dict[str, Any]) -> bytes:
        return self.pdf_service.generate_interview_report_pdf(report)
