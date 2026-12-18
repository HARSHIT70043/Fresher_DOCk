from typing import Any, Dict, List, Optional
from app.schemas.job_schema import JobCreateRequest
from app.services.job_aggregator_service import JobAggregatorService
from app.services.job_service import JobService


class JobController:
    def __init__(
        self,
        service: Optional[JobService] = None,
        aggregator: Optional[JobAggregatorService] = None,
    ) -> None:
        self.service = service or JobService()
        self.aggregator = aggregator or JobAggregatorService()

    def list_jobs(self, user_id: str, q: str = "") -> List[Dict[str, Any]]:
        return self.service.list_jobs(user_id=user_id, query=q)

    async def discover_jobs(
        self,
        q: str = "",
        location: str = "",
        source: str = "all",
        remote_only: bool = False,
        page: int = 1,
        limit: int = 12,
        refresh: bool = False,
    ) -> Dict[str, Any]:
        return await self.aggregator.discover_jobs(
            query=q,
            location=location,
            source=source,
            remote_only=remote_only,
            page=page,
            limit=limit,
            force_refresh=refresh,
        )

    def create_job(self, user_id: str, payload: JobCreateRequest) -> Dict[str, Any]:
        return self.service.create_job(user_id=user_id, payload=payload)

    def delete_job(self, user_id: str, job_id: str) -> Dict[str, str]:
        self.service.delete_job(user_id=user_id, job_id=job_id)
        return {"message": "Job deleted."}
