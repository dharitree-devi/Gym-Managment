from fastapi import FastAPI

from app.core.config import settings
from app.core.exceptions import AppException, app_exception_handler

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
    redoc_url=f"{settings.API_V1_STR}/redoc",
)

# Global handler for AppException raised anywhere in the app.
app.add_exception_handler(AppException, app_exception_handler)


@app.get("/health", tags=["health"])
def health_check():
    """Liveness/readiness probe. Returns 200 when the API is up."""
    return {"status": "ok", "service": settings.PROJECT_NAME}