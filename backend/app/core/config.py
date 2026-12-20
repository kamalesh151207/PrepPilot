from functools import lru_cache
import os
from pathlib import Path
from typing import List
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parents[2]
_ROOT_DIR = _BACKEND_DIR.parent
_IS_VERCEL = bool(os.getenv("VERCEL"))


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=(_ROOT_DIR / ".env", _BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ENVIRONMENT: str = "development"
    APP_NAME: str = "PrepPilot API"
    API_V1_PREFIX: str = "/api/v1"
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Database
    DATABASE_URL: str = (
        "sqlite:////tmp/preppilot_dev.db"
        if _IS_VERCEL
        else "sqlite:///./preppilot_dev.db"
    )

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        if not isinstance(v, str):
            return v
        url = v.strip()
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://") :]
        if url.startswith("postgresql://"):
            return "postgresql+psycopg://" + url[len("postgresql://") :]
        return url

    # AI Provider (Google Gemini)
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"

    # Firebase Admin SDK
    FIREBASE_CREDENTIALS_PATH: str = ""
    FIREBASE_CREDENTIALS_JSON: str = ""
    FIREBASE_PROJECT_ID: str = Field(
        default_factory=lambda: os.getenv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "")
    )
    FIREBASE_STORAGE_BUCKET: str = Field(
        default_factory=lambda: os.getenv("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET", "")
    )

    # Supabase Storage (optional)
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_STORAGE_BUCKET: str = "resumes"
    SUPABASE_PROFILE_BUCKET: str = "profile-images"

    # Monitoring
    SENTRY_DSN: str = ""

    # Admin emails (comma-separated)
    ADMIN_EMAILS: str = ""

    # Uploads
    MAX_RESUME_SIZE_BYTES: int = 5 * 1024 * 1024  # 5MB
    LOCAL_UPLOAD_DIR: str = "/tmp/uploads" if _IS_VERCEL else "uploads"

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def admin_emails_list(self) -> List[str]:
        return [e.strip().lower() for e in self.ADMIN_EMAILS.split(",") if e.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
