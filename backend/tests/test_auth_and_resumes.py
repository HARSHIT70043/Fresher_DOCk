import io
from docx import Document as DocxDocument
from fastapi.testclient import TestClient

from app.main import create_app


def test_auth_resumes_jobs_and_applications_crud(fake_db):
    app = create_app()
    client = TestClient(app)

    # Register & verify /me cookie auth
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Harshit Kumar",
            "email": "harshit@example.com",
            "password": "StrongPassword1!",
            "target_role": "Backend Engineer",
        },
    )
    assert reg.status_code == 200
    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "harshit@example.com"

    # Upload DOCX resume
    doc = DocxDocument()
    doc.add_paragraph("Personal Summary")
    doc.add_paragraph("Python & FastAPI engineer.")
    doc.add_paragraph("Technical Skills")
    doc.add_paragraph("Python, FastAPI, MongoDB")
    buf = io.BytesIO()
    doc.save(buf)

    upload_resp = client.post(
        "/api/resumes/upload",
        files={
            "file": (
                "my_resume.docx",
                buf.getvalue(),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
        data={"title": "Uploaded DOCX Resume"},
    )
    assert upload_resp.status_code == 200
    resume_id = upload_resp.json()["id"]
    assert upload_resp.json()["source_type"] == "docx"

    # Download resume PDF
    pdf_resp = client.get(f"/api/resumes/{resume_id}/pdf")
    assert pdf_resp.status_code == 200
    assert pdf_resp.content.startswith(b"%PDF")

    # Seeded jobs discovery
    jobs_resp = client.get("/api/jobs?q=FastAPI")
    assert jobs_resp.status_code == 200
    assert len(jobs_resp.json()) >= 1

    # Application tracker create & update
    app_create = client.post(
        "/api/applications",
        json={"company": "CloudScale", "role": "FastAPI Dev", "status": "applied"},
    )
    assert app_create.status_code == 200
    app_id = app_create.json()["id"]

    app_update = client.put(
        f"/api/applications/{app_id}",
        json={"status": "interviewing", "notes": "Technical round scheduled"},
    )
    assert app_update.status_code == 200
    assert app_update.json()["status"] == "interviewing"
