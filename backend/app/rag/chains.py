import json
import re
from typing import Any, Callable, Dict, List, Optional

from langchain_openai import ChatOpenAI

from app.config.logging import get_logger
from app.config.settings import Settings, get_settings
from app.rag.prompts import (
    ANSWER_EVALUATION_PROMPT,
    FOLLOW_UP_QUESTION_PROMPT,
    INTERVIEW_QUESTION_PROMPT,
    INTERVIEW_REPORT_PROMPT,
    RESUME_ANALYZER_PROMPT,
)
from app.schemas.evaluation_schema import EvaluationResult

logger = get_logger(__name__)


class LLMServiceError(RuntimeError):
    """Raised when the Groq LLM service is unconfigured or fails."""


MODE_INSTRUCTIONS: Dict[str, str] = {
    "resume": (
        "Ask personalized questions grounded directly in the candidate's resume: "
        "technical skills, projects, internships/work experience, education, and achievements."
    ),
    "technical": (
        "Ask deep technical fundamentals and stack-specific questions tailored to the candidate's listed skills "
        "(e.g. DSA, OS, DBMS, Computer Networks, OOP, JavaScript, React, Node.js, Python, FastAPI, MongoDB, REST APIs)."
    ),
    "project": (
        "Deeply analyze the candidate's projects: system architecture, technology choices, database schema, "
        "API design, authentication, security, performance, scalability, challenges, trade-offs, and improvements."
    ),
    "hr": (
        "Ask behavioral, situational, teamwork, leadership, and role-motivation HR questions, "
        "using the candidate's resume background as context."
    ),
    "job_description": (
        "Compare the candidate's resume against the pasted job description and probe required skills, "
        "preferred skills, role responsibilities, technical requirements, and gap areas."
    ),
}


def extract_json_payload(raw_text: str) -> Dict[str, Any]:
    """Parse JSON from an LLM response, stripping optional markdown code fences."""
    cleaned = (raw_text or "").strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
    if match:
        try:
            parsed = json.loads(match.group(0))
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError as exc:
            raise LLMServiceError(f"LLM returned invalid JSON: {exc}") from exc
    raise LLMServiceError("LLM response did not contain a valid JSON object.")


def build_groq_chat_model(
    settings: Optional[Settings] = None,
    temperature: float = 0.3,
) -> ChatOpenAI:
    """Create a LangChain ChatOpenAI client backed by Groq's OpenAI-compatible API."""
    cfg = settings or get_settings()
    if not cfg.GROQ_API_KEY or cfg.GROQ_API_KEY == "your_groq_api_key_here":
        raise LLMServiceError(
            "GROQ_API_KEY is not configured. Set a valid Groq API key in backend/.env."
        )
    return ChatOpenAI(
        model=cfg.GROQ_MODEL,
        api_key=cfg.GROQ_API_KEY,
        base_url=cfg.GROQ_BASE_URL,
        temperature=temperature,
        timeout=cfg.GROQ_TIMEOUT_SECONDS,
        max_retries=1,
    )


class BaseGroqChain:
    """Base LangChain + Groq runnable wrapper supporting optional test LLM injection."""

    def __init__(
        self,
        settings: Optional[Settings] = None,
        llm_invoker: Optional[Callable[[Any], str]] = None,
        temperature: float = 0.3,
    ) -> None:
        self.settings = settings or get_settings()
        self._llm_invoker = llm_invoker
        self.temperature = temperature

    def _invoke_prompt(self, prompt_template: Any, variables: Dict[str, Any]) -> Dict[str, Any]:
        messages = prompt_template.format_messages(**variables)
        if self._llm_invoker is not None:
            raw_output = self._llm_invoker(messages)
            return extract_json_payload(raw_output)

        model = build_groq_chat_model(self.settings, temperature=self.temperature)
        try:
            response = model.invoke(messages)
            content = response.content if isinstance(response.content, str) else str(response.content)
            return extract_json_payload(content)
        except LLMServiceError:
            raise
        except Exception as exc:
            logger.error("Groq LLM invocation failed: %s", exc)
            raise LLMServiceError(f"Groq LLM request failed: {exc}") from exc


class InterviewQuestionGenerator(BaseGroqChain):
    """Generates personalized initial/next interview questions from RAG context."""

    def generate(
        self,
        mode: str,
        target_role: str,
        difficulty: str,
        question_number: int,
        total_questions: int,
        resume_context: str,
        job_description: str = "",
        previous_questions: Optional[List[str]] = None,
        topics_covered: Optional[List[str]] = None,
        topic_hint: str = "",
    ) -> Dict[str, Any]:
        prev_q_str = (
            "\n".join(f"- {q}" for q in (previous_questions or []))
            or "None yet."
        )
        topics_str = ", ".join(topics_covered or []) or "None yet"
        result = self._invoke_prompt(
            INTERVIEW_QUESTION_PROMPT,
            {
                "mode": mode,
                "mode_instructions": MODE_INSTRUCTIONS.get(mode, MODE_INSTRUCTIONS["resume"]),
                "target_role": target_role,
                "difficulty": difficulty,
                "question_number": question_number,
                "total_questions": total_questions,
                "resume_context": resume_context,
                "job_description": job_description or "Not provided.",
                "previous_questions": prev_q_str,
                "topics_covered": topics_str,
                "topic_hint": topic_hint or "None",
            },
        )
        question_text = str(result.get("question") or "").strip()
        if not question_text:
            raise LLMServiceError("Question generator returned an empty question.")
        return {
            "question": question_text,
            "topic": str(result.get("topic") or "Resume & Technical Fit").strip(),
            "difficulty": str(result.get("difficulty") or difficulty).lower(),
            "is_follow_up": False,
        }


class FollowUpGenerator(BaseGroqChain):
    """Generates context-aware follow-up questions based on candidate's previous response."""

    def generate(
        self,
        mode: str,
        target_role: str,
        difficulty: str,
        resume_context: str,
        previous_question: str,
        candidate_answer: str,
        evaluation: EvaluationResult,
        previous_questions: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        prev_q_str = "\n".join(f"- {q}" for q in (previous_questions or [])) or "None"
        result = self._invoke_prompt(
            FOLLOW_UP_QUESTION_PROMPT,
            {
                "mode": mode,
                "target_role": target_role,
                "difficulty": difficulty,
                "resume_context": resume_context,
                "previous_question": previous_question,
                "candidate_answer": candidate_answer,
                "score": evaluation.score,
                "weaknesses": "; ".join(evaluation.weaknesses) or "None noted",
                "missing_points": "; ".join(evaluation.missing_points) or "None noted",
                "previous_questions": prev_q_str,
            },
        )
        question_text = str(result.get("question") or "").strip()
        if not question_text:
            raise LLMServiceError("Follow-up generator returned an empty question.")
        return {
            "question": question_text,
            "topic": str(result.get("topic") or "Follow-up Deep Dive").strip(),
            "difficulty": str(result.get("difficulty") or difficulty).lower(),
            "is_follow_up": True,
        }


class AnswerEvaluator(BaseGroqChain):
    """Evaluates a candidate's interview answer into structured 0-10 scores & feedback."""

    def evaluate(
        self,
        target_role: str,
        mode: str,
        difficulty: str,
        resume_context: str,
        topic: str,
        question: str,
        answer: str,
    ) -> EvaluationResult:
        raw = self._invoke_prompt(
            ANSWER_EVALUATION_PROMPT,
            {
                "target_role": target_role,
                "mode": mode,
                "difficulty": difficulty,
                "resume_context": resume_context,
                "topic": topic,
                "question": question,
                "answer": answer,
            },
        )
        # Clamp scores safely to [0, 10]
        for key in (
            "score",
            "technical_accuracy",
            "conceptual_understanding",
            "communication",
            "depth",
            "relevance",
            "problem_solving",
        ):
            if key in raw:
                try:
                    raw[key] = round(max(0.0, min(10.0, float(raw[key]))), 2)
                except (TypeError, ValueError):
                    raw[key] = 0.0
        return EvaluationResult(**raw)


class InterviewReportChain(BaseGroqChain):
    """Synthesizes personalized post-interview recommendations and practice questions."""

    def generate_recommendations(
        self,
        target_role: str,
        mode: str,
        difficulty: str,
        overall_score: float,
        strongest_topics: List[str],
        weakest_topics: List[str],
        missing_concepts: List[str],
        breakdown_summary: str,
    ) -> Dict[str, List[str]]:
        raw = self._invoke_prompt(
            INTERVIEW_REPORT_PROMPT,
            {
                "target_role": target_role,
                "mode": mode,
                "difficulty": difficulty,
                "overall_score": overall_score,
                "strongest_topics": ", ".join(strongest_topics) or "None identified",
                "weakest_topics": ", ".join(weakest_topics) or "None identified",
                "missing_concepts": ", ".join(missing_concepts) or "None",
                "breakdown_summary": breakdown_summary,
            },
        )
        return {
            "preparation_recommendations": [
                str(x) for x in (raw.get("preparation_recommendations") or [])
            ],
            "recommended_revision_topics": [
                str(x) for x in (raw.get("recommended_revision_topics") or [])
            ],
            "suggested_practice_questions": [
                str(x) for x in (raw.get("suggested_practice_questions") or [])
            ],
        }


class ResumeAnalyzerChain(BaseGroqChain):
    """Analyzes a resume against a job description using Groq + LangChain."""

    def analyze(
        self,
        job_title: str,
        job_description: str,
        resume_text: str,
    ) -> Dict[str, Any]:
        raw = self._invoke_prompt(
            RESUME_ANALYZER_PROMPT,
            {
                "job_title": job_title,
                "job_description": job_description,
                "resume_text": resume_text,
            },
        )
        score = int(max(0, min(100, int(raw.get("match_score", 0)))))
        return {
            "match_score": score,
            "matched_skills": [str(x) for x in (raw.get("matched_skills") or [])],
            "missing_skills": [str(x) for x in (raw.get("missing_skills") or [])],
            "strengths": [str(x) for x in (raw.get("strengths") or [])],
            "improvements": [str(x) for x in (raw.get("improvements") or [])],
            "rewritten_bullets": [str(x) for x in (raw.get("rewritten_bullets") or [])],
            "summary": str(raw.get("summary") or ""),
        }
