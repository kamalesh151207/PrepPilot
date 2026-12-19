import io
import logging
import os
import shutil
import uuid
from pathlib import Path
from typing import List
import httpx
from fastapi import HTTPException, status
from PIL import Image, ImageOps

from app.core.config import get_settings

logger = logging.getLogger(__name__)


async def store_resume_file(
    file_bytes: bytes, user_id: str, original_filename: str
) -> str:
    """
    Store resume PDF securely.
    Uses Supabase Storage if configured, otherwise falls back to local secure storage.
    """
    settings = get_settings()
    safe_ext = ".pdf"
    object_name = f"{user_id}/{uuid.uuid4()}{safe_ext}"

    # 1. Supabase Storage
    if settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY:
        upload_url = (
            f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/"
            f"{settings.SUPABASE_STORAGE_BUCKET}/{object_name}"
        )
        headers = {
            "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
            "Content-Type": "application/pdf",
            "x-upsert": "true",
        }
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(upload_url, content=file_bytes, headers=headers)
                if resp.status_code in (200, 201):
                    return f"supabase://{settings.SUPABASE_STORAGE_BUCKET}/{object_name}"
                logger.warning("Supabase upload returned %s: %s", resp.status_code, resp.text)
        except Exception as exc:
            logger.warning("Supabase upload failed, falling back: %s", exc)

    # 2. Local secure storage fallback
    upload_root = Path(settings.LOCAL_UPLOAD_DIR) / user_id
    upload_root.mkdir(parents=True, exist_ok=True)
    local_path = upload_root / f"{uuid.uuid4()}{safe_ext}"
    local_path.write_bytes(file_bytes)
    return f"local://{os.fspath(local_path)}"


def delete_user_resume_files(user_id: str, file_urls: List[str]) -> None:
    """Remove all stored resume files belonging strictly to user_id."""
    settings = get_settings()

    for url in file_urls:
        if url.startswith("local://"):
            raw_path = Path(url.removeprefix("local://"))
            try:
                if raw_path.exists() and raw_path.is_file():
                    raw_path.unlink()
            except Exception as exc:
                logger.warning("Could not delete local resume file: %s", exc)

    user_upload_dir = Path(settings.LOCAL_UPLOAD_DIR) / user_id
    if user_upload_dir.exists() and user_upload_dir.is_dir():
        try:
            shutil.rmtree(user_upload_dir)
        except Exception as exc:
            logger.warning("Could not remove user upload directory: %s", exc)


ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}
MAX_AVATAR_BYTES = 5 * 1024 * 1024


def validate_and_optimize_avatar(file_bytes: bytes) -> bytes:
    """Validate JPG/PNG/WebP image, strip EXIF, resize to 400x400, and encode as WebP."""
    if not file_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded image is empty.")
    if len(file_bytes) > MAX_AVATAR_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Profile photo must be 5 MB or smaller.",
        )

    try:
        with Image.open(io.BytesIO(file_bytes)) as img:
            if (img.format or "").upper() not in ALLOWED_IMAGE_FORMATS:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Only JPG, JPEG, PNG, and WebP images are supported.",
                )
            rgb = ImageOps.exif_transpose(img).convert("RGB")
            fitted = ImageOps.fit(rgb, (400, 400), method=Image.Resampling.LANCZOS)
            out = io.BytesIO()
            fitted.save(out, format="WEBP", quality=85, method=6)
            return out.getvalue()
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or corrupted image file.",
        )


async def _ensure_supabase_profile_bucket(client: httpx.AsyncClient, base_url: str, key: str, bucket: str) -> None:
    headers = {"Authorization": f"Bearer {key}", "apikey": key}
    check = await client.get(f"{base_url}/storage/v1/bucket/{bucket}", headers=headers)
    if check.status_code == 404:
        await client.post(
            f"{base_url}/storage/v1/bucket",
            headers={**headers, "Content-Type": "application/json"},
            json={"id": bucket, "name": bucket, "public": True},
        )


async def store_profile_photo(optimized_bytes: bytes, firebase_uid: str, api_base_url: str) -> str:
    """Store optimized WebP avatar in Supabase Storage (if configured) or local uploads."""
    settings = get_settings()
    filename = f"{uuid.uuid4()}.webp"
    object_path = f"{firebase_uid}/{filename}"

    if settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY:
        base_url = settings.SUPABASE_URL.rstrip("/")
        bucket = settings.SUPABASE_PROFILE_BUCKET
        headers = {
            "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
            "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
            "Content-Type": "image/webp",
            "x-upsert": "true",
        }
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                await _ensure_supabase_profile_bucket(
                    client, base_url, settings.SUPABASE_SERVICE_ROLE_KEY, bucket
                )
                resp = await client.post(
                    f"{base_url}/storage/v1/object/{bucket}/{object_path}",
                    content=optimized_bytes,
                    headers=headers,
                )
                if resp.status_code in (200, 201):
                    return f"{base_url}/storage/v1/object/public/{bucket}/{object_path}"
                logger.warning("Supabase avatar upload returned %s", resp.status_code)
        except Exception as exc:
            logger.warning("Supabase avatar upload failed, using local fallback: %s", exc)

    local_dir = Path(settings.LOCAL_UPLOAD_DIR) / "profile-images" / firebase_uid
    local_dir.mkdir(parents=True, exist_ok=True)
    (local_dir / filename).write_bytes(optimized_bytes)
    return f"{api_base_url.rstrip('/')}{settings.API_V1_PREFIX}/settings/profile-photo/{firebase_uid}/{filename}"


async def delete_profile_photo_by_url(photo_url: str | None, firebase_uid: str) -> None:
    """Delete a PrepPilot-managed profile photo belonging strictly to firebase_uid."""
    if not photo_url:
        return
    settings = get_settings()

    marker = f"/settings/profile-photo/{firebase_uid}/"
    if marker in photo_url:
        filename = photo_url.split(marker, 1)[1].split("?", 1)[0]
        if "/" not in filename and ".." not in filename:
            local_file = Path(settings.LOCAL_UPLOAD_DIR) / "profile-images" / firebase_uid / filename
            if local_file.exists() and local_file.is_file():
                local_file.unlink()
        return

    bucket = settings.SUPABASE_PROFILE_BUCKET
    supa_marker = f"/storage/v1/object/public/{bucket}/{firebase_uid}/"
    if supa_marker in photo_url and settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY:
        filename = photo_url.split(supa_marker, 1)[1].split("?", 1)[0]
        if "/" not in filename and ".." not in filename:
            base_url = settings.SUPABASE_URL.rstrip("/")
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    await client.delete(
                        f"{base_url}/storage/v1/object/{bucket}/{firebase_uid}/{filename}",
                        headers={
                            "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                            "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                        },
                    )
            except Exception as exc:
                logger.warning("Could not delete Supabase avatar: %s", exc)


def delete_user_profile_dir(firebase_uid: str) -> None:
    """Remove local profile-images directory for firebase_uid on account deletion."""
    settings = get_settings()
    profile_dir = Path(settings.LOCAL_UPLOAD_DIR) / "profile-images" / firebase_uid
    if profile_dir.exists() and profile_dir.is_dir():
        try:
            shutil.rmtree(profile_dir)
        except Exception as exc:
            logger.warning("Could not remove user profile photo directory: %s", exc)
