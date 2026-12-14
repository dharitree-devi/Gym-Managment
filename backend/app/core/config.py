from functools import lru_cache

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application configuration loaded from environment variables.

    Values are read from the ``.env`` file in the backend folder. Never commit
    real secrets (SECRET_KEY, database passwords) to version control — keep them
    in ``.env`` (git-ignored) and provide ``.env.example`` as a template.
    """

    PROJECT_NAME: str = "Gym Management System"
    API_V1_STR: str = "/api/v1"

    # Database (PostgreSQL via psycopg v3)
    DATABASE_URL: str = "postgresql+psycopg://postgres:postgres@localhost:5432/gym_management"

    # Security / JWT
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    QR_TOKEN_EXPIRE_SECONDS: int = 300

    # CORS origins the frontend is allowed to call (comma-separated in .env)
    BACKEND_CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173"

    @property
    def cors_origins_list(self) -> list[str]:
        """Split the comma-separated CORS origins into a list."""
        return [origin.strip() for origin in self.BACKEND_CORS_ORIGINS.split(",") if origin.strip()]

    # File storage for gym logos
    UPLOAD_DIR: str = "uploads"
    MAX_LOGO_SIZE_MB: int = 2
    ALLOWED_LOGO_TYPES: list[str] = ["image/jpeg", "image/png", "image/webp"]

    # Email service ("log" for dev/test logging, "smtp" for live SMTP relay)
    EMAIL_PROVIDER: str = "log"
    EMAIL_FROM: str = "noreply@jovixgym.local"
    SMTP_HOST: str | None = None
    SMTP_PORT: int = 587
    SMTP_USER: str | None = None
    SMTP_PASSWORD: str | None = None
    SMTP_USE_TLS: bool = True

    # Online payment gateway sandbox
    PAYMENT_GATEWAY_PROVIDER: str = "sandbox"
    PAYMENT_WEBHOOK_SECRET: str = "change-me-webhook-secret"

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


@lru_cache
def get_settings() -> Settings:
    """Cached settings instance so env is read once per process."""
    return Settings()


settings = get_settings()