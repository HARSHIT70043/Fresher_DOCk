import io
import struct
import wave
from types import SimpleNamespace
from fastapi.testclient import TestClient

from app.controllers import interview_controller as interview_ctrl_module
from app.main import create_app
from app.routes import job_routes
from app.services.job_aggregator_service import JobAggregatorService


class FakeAsyncJobAggregator(JobAggregatorService):
    """Deterministic stub overriding network fetches to test caching, deduplication, and pagination."""

    def __init__(self) -> None:
        super().__init__()
        self.fetch_calls = 0

    async def _fetch_remotive(self, client, query: str):
        self.fetch_calls += 1
        return [
            {
                "id": "rem-1",
                "title": "Senior Python FastAPI Engineer",
                "company": "Acme Cloud",
                "location": "Remote",
                "job_type": "Full-time",
                "experience_level": "Senior",
                "salary_range": "$120,000 - $150,000",
                "description": "Build RAG services with Python, FastAPI, and Pinecone.",
                "required_skills": ["Python", "FastAPI", "Pinecone"],
                "apply_url": "https://example.com/job/1",
                "source": "Remotive",
                "is_remote": True,
                "posted_at": "2026-12-16",
            },
            {
                "id": "rem-2",
                "title": "React Frontend Developer",
                "company": "Pixel Labs",
                "location": "USA",
                "job_type": "Full-time",
                "experience_level": "Mid-level",
                "salary_range": "",
                "description": "Build dashboards in React and Redux Toolkit.",
                "required_skills": ["React", "Redux"],
                "apply_url": "https://example.com/job/2",
                "source": "Remotive",
                "is_remote": False,
                "posted_at": "2026-12-16",
            },
        ]

    async def _fetch_arbeitnow(self, client, query: str):
        # Duplicate of Acme Cloud + 1 unique job
        return [
            {
                "id": "arb-dup",
                "title": "Senior Python FastAPI Engineer",
                "company": "Acme Cloud",
                "location": "Remote",
                "job_type": "Full-time",
                "experience_level": "Senior",
                "salary_range": "",
                "description": "Duplicate entry should be deduplicated.",
                "required_skills": ["Python"],
                "apply_url": "https://example.com/dup",
                "source": "Arbeitnow",
                "is_remote": True,
                "posted_at": "2026-12-16",
            },
            {
                "id": "arb-2",
                "title": "AI Engineer",
                "company": "NeuroStack",
                "location": "Remote India",
                "job_type": "Full-time",
                "experience_level": "Mid-level",
                "salary_range": "",
                "description": "LangChain and Python microservices.",
                "required_skills": ["Python", "LangChain"],
                "apply_url": "https://example.com/job/3",
                "source": "Arbeitnow",
                "is_remote": True,
                "posted_at": "2026-12-16",
            },
        ]

    async def _fetch_jobicy(self, client, query: str):
        return []

    async def _fetch_remoteok(self, client, query: str):
        return []

    async def _fetch_himalayas(self, client, query: str):
        return []


def test_job_discover_dedup_cache_and_portal_links(fake_db):
    stub_aggregator = FakeAsyncJobAggregator()
    job_routes.controller.aggregator = stub_aggregator

    app = create_app()
    client = TestClient(app)

    client.post(
        "/api/auth/register",
        json={
            "name": "Job Seeker",
            "email": "seeker@example.com",
            "password": "Password123!",
        },
    )

    resp1 = client.get("/api/jobs/discover?q=python&location=India&remote_only=true&limit=2&page=1")
    assert resp1.status_code == 200
    data1 = resp1.json()
    assert data1["cached"] is False
    # Only remote jobs matching India or Worldwide/Remote without non-remote
    assert data1["total"] == 1
    assert data1["items"][0]["company"] == "NeuroStack"
    platforms = {p["platform"] for p in data1["portal_links"]}
    assert {"LinkedIn", "Naukri", "Indeed", "Wellfound"}.issubset(platforms)

    # All-location query verifies deduplication & caching
    resp2 = client.get("/api/jobs/discover?q=python&page=1&limit=2")
    assert resp2.status_code == 200
    assert resp2.json()["total"] == 3  # 4 raw minus 1 duplicate
    assert resp2.json()["cached"] is False

    resp3 = client.get("/api/jobs/discover?q=python&page=2&limit=2")
    assert resp3.status_code == 200
    assert resp3.json()["cached"] is True
    assert len(resp3.json()["items"]) == 1


def test_voice_transcribe_endpoint_with_wav_audio(fake_db, monkeypatch):
    class FakeTranscriptions:
        def create(self, **kwargs):
            filename, audio_bytes, mime = kwargs["file"]
            assert filename == "recording.wav"
            assert mime == "audio/wav"
            assert len(audio_bytes) > 256
            return SimpleNamespace(text="I used FastAPI and Pinecone for RAG retrieval.")

    class FakeOpenAI:
        def __init__(self, **kwargs):
            self.audio = SimpleNamespace(transcriptions=FakeTranscriptions())

    monkeypatch.setattr(interview_ctrl_module, "OpenAI", FakeOpenAI)
    monkeypatch.setattr(
        interview_ctrl_module,
        "get_settings",
        lambda: SimpleNamespace(
            GROQ_API_KEY="gsk_test_key",
            GROQ_BASE_URL="https://api.groq.com/openai/v1",
            GROQ_TIMEOUT_SECONDS=30,
            MAX_UPLOAD_BYTES=5 * 1024 * 1024,
        ),
    )

    app = create_app()
    client = TestClient(app)
    client.post(
        "/api/auth/register",
        json={
            "name": "Voice Candidate",
            "email": "voice@example.com",
            "password": "Password123!",
        },
    )

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(struct.pack("<" + "h" * 800, *([100] * 800)))

    resp = client.post(
        "/api/interviews/transcribe",
        files={"file": ("recording.wav", buf.getvalue(), "audio/wav")},
    )
    assert resp.status_code == 200
    assert resp.json()["text"] == "I used FastAPI and Pinecone for RAG retrieval."
