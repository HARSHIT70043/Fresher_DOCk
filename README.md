# Job Dock — AI Career & RAG-Powered Mock Interview Platform

An AI-powered career preparation platform built with **React + Vite + Tailwind CSS + Redux Toolkit** on the frontend and **FastAPI + PyMongo + LangChain + Groq + Pinecone** on the backend in a strict MVC architecture.

## Key Features

- **Authentication**: JWT with HTTP-only cookies and bcrypt password hashing (`pwdlib`).
- **Resume Builder & Uploader**: Build structured resumes, upload PDF/DOCX (`pypdf`, `python-docx`), export to PDF (`reportlab`), and index semantic sections in Pinecone.
- **AI Resume Analyzer**: Compare resumes against Job Descriptions for ATS match score, missing skills, and rewritten bullets.
- **Job Discovery & Application Tracker**: Search roles, save custom JDs, track application stages, and launch JD-based mock interviews directly.
- **RAG-Powered AI Mock Interviewer**:
  - Section-aware resume chunking (`ResumeChunker`) + embeddings (`sentence-transformers/all-MiniLM-L6-v2` by default) stored in Pinecone (`resume-embeddings`) with strict per-user `namespace` + metadata (`user_id` & `resume_id`) isolation.
  - Five interview modes: `resume`, `technical`, `project`, `hr`, and `job_description`.
  - One-question-at-a-time adaptive interviewer with follow-up generation (`InterviewQuestionGenerator`, `FollowUpGenerator`), structured 0–10 answer evaluation (`AnswerEvaluator`), Groq Whisper voice transcription + browser text-to-speech, and ReportLab PDF interview reports.
- **Dashboard Analytics**: Recharts visualizations across applications, ATS scores, and mock interview progression.

## Setup

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Fill in MONGODB_URI, JWT_SECRET_KEY, GROQ_API_KEY, PINECONE_API_KEY
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### 3. Run Backend Tests
```bash
cd backend
pytest -v
```
