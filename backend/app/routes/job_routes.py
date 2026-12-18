from typing import List
from fastapi import APIRouter, Depends, Query

from app.config.security import get_current_user_id
from app.controllers.job_controller import JobController
from app.schemas.job_schema import JobCreateRequest, JobDiscoverResponse, JobResponse

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])
controller = JobController()


@router.get("", response_model=List[JobResponse])
def list_jobs(
    q: str = Query(default="", max_length=120),
    user_id: str = Depends(get_current_user_id),
):
    return controller.list_jobs(user_id=user_id, q=q)


@router.get("/discover", response_model=JobDiscoverResponse)
async def discover_jobs(
    q: str = Query(default="", max_length=120),
    location: str = Query(default="", max_length=100),
    source: str = Query(default="all", max_length=40),
    remote_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=50),
    refresh: bool = Query(default=False),
    user_id: str = Depends(get_current_user_id),
):
    return await controller.discover_jobs(
        q=q,
        location=location,
        source=source,
        remote_only=remote_only,
        page=page,
        limit=limit,
        refresh=refresh,
    )


@router.post("", response_model=JobResponse)
def create_job(
    payload: JobCreateRequest,
    user_id: str = Depends(get_current_user_id),
):
    return controller.create_job(user_id=user_id, payload=payload)


@router.delete("/{job_id}")
def delete_job(job_id: str, user_id: str = Depends(get_current_user_id)):
    return controller.delete_job(user_id=user_id, job_id=job_id)
