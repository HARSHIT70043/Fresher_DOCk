from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.config.database import close_database, ensure_indexes
from app.config.logging import configure_logging, get_logger
from app.config.security import limiter
from app.config.settings import get_settings
from app.routes import (
    analysis_routes,
    application_routes,
    auth_routes,
    interview_routes,
    job_routes,
    resume_routes,
)

configure_logging()
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    logger.info("Starting Job Dock API in %s mode", settings.ENVIRONMENT)
    ensure_indexes()
    yield
    close_database()
    logger.info("Shutting down Job Dock API")


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Job Dock AI Career & Mock Interview Platform",
        version="1.0.0",
        lifespan=lifespan,
    )
    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.FRONTEND_URL, "http://127.0.0.1:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/health", tags=["Health"])
    def health_check():
        return {"status": "ok", "service": "job-dock-api"}

    allowed_origins = {settings.FRONTEND_URL, "http://127.0.0.1:5173"}

    def _cors_headers(request: Request) -> dict[str, str]:
        origin = request.headers.get("origin", "")
        allow_origin = origin if origin in allowed_origins else settings.FRONTEND_URL
        return {
            "Access-Control-Allow-Origin": allow_origin,
            "Access-Control-Allow-Credentials": "true",
        }

    @app.exception_handler(PyMongoError)
    async def pymongo_exception_handler(request: Request, exc: PyMongoError):
        logger.error("MongoDB error on %s: %s", request.url.path, exc)
        return JSONResponse(
            status_code=503,
            content={
                "detail": "Database connection unavailable. Verify MongoDB Atlas Network Access IP allowlist and cluster status."
            },
            headers=_cors_headers(request),
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        logger.exception("Unhandled server error on %s", request.url.path)
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected internal server error occurred."},
            headers=_cors_headers(request),
        )

    app.include_router(auth_routes.router)
    app.include_router(resume_routes.router)
    app.include_router(job_routes.router)
    app.include_router(application_routes.router)
    app.include_router(analysis_routes.router)
    app.include_router(interview_routes.router)
    return app


app = create_app()
