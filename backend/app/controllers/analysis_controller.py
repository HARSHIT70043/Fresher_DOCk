from typing import Any, Dict, List, Optional
from app.schemas.analysis_schema import AnalyzeResumeRequest
from app.services.analysis_service import AnalysisService


class AnalysisController:
    def __init__(self, service: Optional[AnalysisService] = None) -> None:
        self.service = service or AnalysisService()

    def analyze(self, user_id: str, payload: AnalyzeResumeRequest) -> Dict[str, Any]:
        return self.service.analyze_resume(user_id=user_id, payload=payload)

    def list_all(self, user_id: str) -> List[Dict[str, Any]]:
        return self.service.list_analyses(user_id=user_id)
