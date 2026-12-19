import logging
from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, Request, Response, UploadFile, status
from fastapi.responses import FileResponse
from firebase_admin import auth as firebase_auth
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core import security
from app.core.config import get_settings as get_app_settings
from app.core.database import get_db
from app.models.deleted_account import DeletedAccount
from app.models.resume import Resume
from app.models.skill import UserSkill
from app.models.user import User
from app.schemas.user import SettingsUpdatePayload, UserResponse
from app.services.storage_service import (
    delete_profile_photo_by_url,
    delete_user_profile_dir,
    delete_user_resume_files,
    store_profile_photo,
    validate_and_optimize_avatar,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("", response_model=UserResponse)
def get_settings(current_user: User = Depends(get_current_user)):
    """Retrieve user settings and profile."""
    return current_user


@router.put("", response_model=UserResponse)
def update_settings(
    payload: SettingsUpdatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update profile, preferences, skills, or weekly preparation hours."""
    for field in (
        "name",
        "photo_url",
        "phone",
        "location",
        "bio",
        "college",
        "degree",
        "department",
        "year",
        "graduation_year",
        "target_role",
        "career_objective",
        "preferred_roles",
        "interests",
        "target_companies",
        "preparation_goals",
        "weekly_hours",
        "notifications_enabled",
        "theme_preference",
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(current_user, field, val)

    if payload.skills is not None:
        db.query(UserSkill).filter(UserSkill.user_id == current_user.id).delete()
        for item in payload.skills:
            db.add(
                UserSkill(
                    user_id=current_user.id,
                    skill=item.skill,
                    category=item.category,
                    self_assessed_level=item.self_assessed_level,
                )
            )

    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/profile-photo", response_model=UserResponse)
async def upload_profile_photo(
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Upload, crop/optimize, and persist a new profile photo, removing the previous one."""
    raw_bytes = await file.read()
    optimized = validate_and_optimize_avatar(raw_bytes)
    previous_url = current_user.photo_url

    new_url = await store_profile_photo(
        optimized,
        current_user.firebase_uid,
        str(request.base_url),
    )
    current_user.photo_url = new_url
    db.commit()
    db.refresh(current_user)

    if previous_url and previous_url != new_url:
        await delete_profile_photo_by_url(previous_url, current_user.firebase_uid)

    return current_user


@router.delete("/profile-photo", response_model=UserResponse)
async def remove_profile_photo(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Remove the user's profile photo from storage and clear photo_url."""
    previous_url = current_user.photo_url
    current_user.photo_url = None
    db.commit()
    db.refresh(current_user)

    if previous_url:
        await delete_profile_photo_by_url(previous_url, current_user.firebase_uid)

    return current_user


@router.get("/profile-photo/{firebase_uid}/{filename}")
def get_local_profile_photo(firebase_uid: str, filename: str):
    """Serve locally stored optimized profile photos when Supabase Storage is not configured."""
    if "/" in firebase_uid or ".." in firebase_uid or "/" in filename or ".." in filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid path.")
    settings = get_app_settings()
    file_path = Path(settings.LOCAL_UPLOAD_DIR) / "profile-images" / firebase_uid / filename
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Photo not found.")
    return FileResponse(
        file_path,
        media_type="image/webp",
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )


@router.delete("/account", status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(
    response: Response,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Securely delete the authenticated user:
    1. When Firebase Admin service-account credentials are configured, revoke
       refresh tokens and delete the Firebase Auth user first (idempotent on
       UserNotFoundError). Abort before touching DB if Firebase deletion fails.
    2. Record a DeletedAccount tombstone for the UID and cascade-delete all
       database records atomically.
    """
    user_id = current_user.id
    firebase_uid = current_user.firebase_uid
    photo_url = current_user.photo_url
    firebase_deleted_server = False

    file_urls = [
        r.file_url
        for r in db.query(Resume).filter(Resume.user_id == user_id).all()
        if r.file_url
    ]

    if security._has_service_account and security._firebase_app is not None:
        try:
            firebase_auth.revoke_refresh_tokens(firebase_uid, app=security._firebase_app)
        except firebase_auth.UserNotFoundError:
            pass
        except Exception as exc:
            logger.warning("Could not revoke refresh tokens: %s", type(exc).__name__)

        try:
            firebase_auth.delete_user(firebase_uid, app=security._firebase_app)
            firebase_deleted_server = True
        except firebase_auth.UserNotFoundError:
            firebase_deleted_server = True
        except Exception as exc:
            logger.error("Firebase Admin delete_user failed (%s): %s", type(exc).__name__, exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Could not delete Firebase authentication account. Please retry.",
            )

    existing_tombstone = (
        db.query(DeletedAccount)
        .filter(DeletedAccount.firebase_uid == firebase_uid)
        .first()
    )
    if not existing_tombstone:
        db.add(DeletedAccount(firebase_uid=firebase_uid))

    db.delete(current_user)
    db.commit()

    delete_user_resume_files(user_id, file_urls)
    await delete_profile_photo_by_url(photo_url, firebase_uid)
    delete_user_profile_dir(firebase_uid)

    response.headers["X-Firebase-Deleted-Server"] = (
        "true" if firebase_deleted_server else "false"
    )
    return None
