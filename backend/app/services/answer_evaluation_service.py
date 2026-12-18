from typing import Any, Dict, Optional

from app.rag.chains import AnswerEvaluator
from app.schemas.evaluation_schema import EvaluationResult
from app.services.retrieval_service import RetrievalService


class AnswerEvaluationService:
    """Evaluates candidate answers against retrieved resume context using Groq + LangChain."""

    def __init__(
        self,
        retrieval_service: Optional[RetrievalService] = None,
        answer_evaluator: Optional[AnswerEvaluator] = None,
    ) -> None:
        self.retrieval_service = retrieval_service or RetrievalService()
        self.answer_evaluator = answer_evaluator or AnswerEvaluator()

    def evaluate_answer(
        self,
        session: Dict[str, Any],
        question: Dict[str, Any],
        answer_text: str,
    ) -> EvaluationResult:
        retrieved = self.retrieval_service.retrieve_context(
            user_id=session["user_id"],
            resume_id=session["resume_id"],
            query=f"{question.get('topic', '')}: {question.get('question_text', '')}",
        )
        return self.answer_evaluator.evaluate(
            target_role=session["target_role"],
            mode=session["mode"],
            difficulty=question.get("difficulty", session["difficulty"]),
            resume_context=retrieved["context_text"],
            topic=question.get("topic", "General"),
            question=question.get("question_text", ""),
            answer=answer_text,
        )
