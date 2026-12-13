"""Storage adapters for gym logos.

Each gym stores only ``logo_url`` and ``logo_storage_key`` in the database —
never arbitrary image bytes. The actual image file lives in storage (local
filesystem in dev; S3-compatible in prod via the same interface).

Usage::

    from app.core.storage import get_storage
    storage = get_storage()
    key, url = storage.save(uploaded_file, gym_id)
"""

import os
import shutil
import uuid
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Tuple

from fastapi import UploadFile
from app.core.config import settings


class BaseStorage(ABC):
    """Abstract storage interface."""

    @abstractmethod
    def save(self, file: UploadFile, gym_id: int) -> Tuple[str, str]:
        """Save an uploaded file. Returns (storage_key, public_url)."""

    @abstractmethod
    def get_url(self, storage_key: str) -> str:
        """Return the public URL for a stored file."""

    @abstractmethod
    def delete(self, storage_key: str) -> None:
        """Delete a stored file."""


class LocalStorage(BaseStorage):
    """Local filesystem storage (development).

    Files are stored under ``<UPLOAD_DIR>/gym_logos/<gym_id>/<storage_key>``.
    Public URLs are ``/uploads/gym_logos/<gym_id>/<storage_key>``.
    """

    def __init__(self):
        self.upload_dir = Path(settings.UPLOAD_DIR)
        self.logo_dir = self.upload_dir / "gym_logos"

    def _validate(self, file: UploadFile) -> None:
        """Validate image type and size before saving."""
        # Content type check
        if file.content_type not in settings.ALLOWED_LOGO_TYPES:
            raise ValueError(
                f"Invalid image type '{file.content_type}'. "
                f"Allowed: {', '.join(settings.ALLOWED_LOGO_TYPES)}"
            )

        # Size check — read the file to determine its size
        file.file.seek(0, os.SEEK_END)
        size = file.file.tell()
        file.file.seek(0)
        max_bytes = settings.MAX_LOGO_SIZE_MB * 1024 * 1024
        if size > max_bytes:
            raise ValueError(
                f"File too large: {size / 1024 / 1024:.1f}MB. "
                f"Max allowed: {settings.MAX_LOGO_SIZE_MB}MB."
            )

    def save(self, file: UploadFile, gym_id: int) -> Tuple[str, str]:
        self._validate(file)

        gym_dir = self.logo_dir / str(gym_id)
        gym_dir.mkdir(parents=True, exist_ok=True)

        # Generate a unique storage key: gym_id/uuid.ext
        ext = Path(file.filename or "").suffix.lower() or ".bin"
        storage_key = f"gym_logos/{gym_id}/{uuid.uuid4().hex}{ext}"
        dest = self.upload_dir / storage_key
        dest.parent.mkdir(parents=True, exist_ok=True)

        # Stream the upload to disk
        with dest.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        public_url = f"/uploads/{storage_key}"
        return storage_key, public_url

    def get_url(self, storage_key: str) -> str:
        return f"/uploads/{storage_key}"

    def delete(self, storage_key: str) -> None:
        path = self.upload_dir / storage_key
        if path.exists():
            path.unlink()


_storage: BaseStorage | None = None


def get_storage() -> BaseStorage:
    """Singleton storage instance. Swap in S3/Cloudflare R2 here for production."""
    global _storage
    if _storage is None:
        _storage = LocalStorage()
    return _storage