from typing import Any, Dict, List, Optional
from fastapi import HTTPException, Response, UploadFile, status
from openai import OpenAI

from app.config.settings import get_settings

from app.schemas.interview_schema import (
    NextQuestionRequest,
    PauseResumeRequest,
    StartInterviewRequest,
    SubmitAnswerRequest,
)
from app.services.interview_service import InterviewService
from app.services.resume_processing_service import ResumeProcessingService


class InterviewController:
    """Controller coordinating interview session endpoints and ownership validation."""

    def __init__(
        self,
        interview_service: Optional[InterviewService] = None,
        processing_service: Optional[ResumeProcessingService] = None,
    ) -> None:
        self.interview_service = interview_service or InterviewService()
        self.processing_service = processing_service or ResumeProcessingService()

    def process_resume(self, user_id: str, resume_id: str) -> Dict[str, Any]:
        return self.processing_service.process_and_index_resume(
            user_id=user_id,
            resume_id=resume_id,
        )

    def start_interview(
        self, user_id: str, payload: StartInterviewRequest
    ) -> Dict[str, Any]:
        return self.interview_service.start_interview(user_id=user_id, payload=payload)

    def list_sessions(self, user_id: str) -> List[Dict[str, Any]]:
        return self.interview_service.list_sessions(user_id=user_id)

    def get_session(self, user_id: str, session_id: str) -> Dict[str, Any]:
        return self.interview_service.get_session(user_id=user_id, session_id=session_id)

    def submit_answer(
        self, user_id: str, session_id: str, payload: SubmitAnswerRequest
    ) -> Dict[str, Any]:
        return self.interview_service.submit_answer(
            user_id=user_id,
            session_id=session_id,
            payload=payload,
        )

    def next_question(
        self, user_id: str, session_id: str, payload: NextQuestionRequest
    ) -> Dict[str, Any]:
        return self.interview_service.next_question(
            user_id=user_id,
            session_id=session_id,
            topic_hint=payload.topic_hint or "",
            elapsed_seconds=payload.elapsed_seconds,
        )

    def pause_interview(
        self, user_id: str, session_id: str, payload: PauseResumeRequest
    ) -> Dict[str, Any]:
        return self.interview_service.pause_interview(
            user_id=user_id,
            session_id=session_id,
            elapsed_seconds=payload.elapsed_seconds,
        )

    def resume_interview(self, user_id: str, session_id: str) -> Dict[str, Any]:
        return self.interview_service.resume_interview(
            user_id=user_id,
            session_id=session_id,
        )

    def end_interview(
        self, user_id: str, session_id: str, payload: PauseResumeRequest
    ) -> Dict[str, Any]:
        return self.interview_service.end_interview(
            user_id=user_id,
            session_id=session_id,
            elapsed_seconds=payload.elapsed_seconds,
        )

    def get_report(self, user_id: str, session_id: str) -> Dict[str, Any]:
        return self.interview_service.get_report(user_id=user_id, session_id=session_id)

    def get_history(self, user_id: str) -> List[Dict[str, Any]]:
        return self.interview_service.get_history(user_id=user_id)

    def download_report_pdf(self, user_id: str, session_id: str) -> Response:
        pdf_bytes = self.interview_service.get_report_pdf(
            user_id=user_id, session_id=session_id
        )
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="interview_report_{session_id}.pdf"'
            },
        )

    async def transcribe_audio(self, file: UploadFile) -> Dict[str, str]:
        settings = get_settings()
        if not settings.GROQ_API_KEY or settings.GROQ_API_KEY == "your_groq_api_key_here":
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GROQ_API_KEY is not configured for voice transcription.",
            )
        audio_bytes = await file.read()
        if not audio_bytes or len(audio_bytes) < 256:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Audio recording was empty or too short. Please speak for at least 1 second.",
            )
        if len(audio_bytes) > settings.MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="Audio recording exceeds 5 MB limit.",
            )

        raw_ct = (file.content_type or "audio/wav").split(";", 1)[0].strip().lower()
        ext_map = {
            "audio/wav": "wav",
            "audio/wave": "wav",
            "audio/x-wav": "wav",
            "audio/webm": "webm",
            "video/webm": "webm",
            "audio/ogg": "ogg",
            "audio/mp4": "mp4",
            "audio/mpeg": "mp3",
            "audio/mp3": "mp3",
            "audio/m4a": "m4a",
            "audio/x-m4a": "m4a",
        }
        ext = ext_map.get(raw_ct)
        orig_name = file.filename or ""
        if not ext and "." in orig_name:
            ext = orig_name.rsplit(".", 1)[-1].lower()
        ext = ext or "wav"
        filename = f"recording.{ext}"
        mime = raw_ct if raw_ct.startswith("audio/") else f"audio/{ext}"

        client = OpenAI(
            api_key=settings.GROQ_API_KEY,
            base_url=settings.GROQ_BASE_URL,
            timeout=settings.GROQ_TIMEOUT_SECONDS,
        )
        try:
            transcript = client.audio.transcriptions.create(
                model="whisper-large-v3-turbo",
                file=(filename, audio_bytes, mime),
                language="en",
                prompt="Technical software engineering mock interview answer including terms like FastAPI, React, Redux, MongoDB, Pinecone, JWT, API, Python, Docker.",
            )
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Groq Whisper transcription failed: {exc}",
            ) from exc

        text = (getattr(transcript, "text", None) or "").strip()
        return {"text": text}
