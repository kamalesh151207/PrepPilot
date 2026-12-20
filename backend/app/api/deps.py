import hashlib
import logging
from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import verify_firebase_token
from app.models.deleted_account import DeletedAccount
from app.models.user import User

logger = logging.getLogger(__name__)


def get_current_user(
    authorization: str = Header(None),
    db: Session = Depends(get_db),
) -> User:
    """Authenticate request via Firebase ID token and return or provision User."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header.",
        )

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Empty authentication token.",
        )

    claims = verify_firebase_token(token)
    firebase_uid = claims.get("uid") or claims.get("sub")
    if not firebase_uid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing user identifier.",
        )

    uid_hash = hashlib.sha256(firebase_uid.encode("utf-8")).hexdigest()[:12]
    logger.info("auth_verify_stage=token_verified uid_hash=%s", uid_hash)

    is_deleted = (
        db.query(DeletedAccount)
        .filter(DeletedAccount.firebase_uid == firebase_uid)
        .first()
    )
    if is_deleted is not None:
        logger.info("auth_check uid_hash=%s is_deleted=true", uid_hash)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="This account has been deleted.",
        )

    logger.info("supabase_profile_lookup status=start uid_hash=%s", uid_hash)
    user = db.query(User).filter(User.firebase_uid == firebase_uid).first()
    if user is None:
        logger.info("supabase_profile_lookup status=missing uid_hash=%s", uid_hash)
        logger.info("supabase_profile_create status=start uid_hash=%s", uid_hash)
        settings = get_settings()
        email = (claims.get("email") or f"{firebase_uid}@users.preppilot.local").lower()
        name = claims.get("name") or email.split("@")[0]
        photo_url = claims.get("picture")
        role = "admin" if email in settings.admin_emails_list else "student"

        user = User(
            firebase_uid=firebase_uid,
            email=email,
            name=name,
            photo_url=photo_url,
            user_role=role,
        )
        db.add(user)
        try:
            db.commit()
            db.refresh(user)
            logger.info("supabase_profile_create status=success uid_hash=%s", uid_hash)
        except IntegrityError:
            db.rollback()
            user = db.query(User).filter(User.firebase_uid == firebase_uid).first()
            if user is None:
                logger.warning("supabase_profile_create status=conflict uid_hash=%s", uid_hash)
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Account with this email already exists under another sign-in provider.",
                )
    else:
        logger.info("supabase_profile_lookup status=found uid_hash=%s", uid_hash)
        # Safely sync missing display name or Google photo without overwriting user-edited values
        updated = False
        claim_name = claims.get("name")
        claim_picture = claims.get("picture")
        default_prefix = user.email.split("@")[0] if user.email else ""
        if claim_name and (not user.name or user.name == default_prefix):
            user.name = claim_name
            updated = True
        if claim_picture and not user.photo_url:
            user.photo_url = claim_picture
            updated = True
        if updated:
            db.commit()
            db.refresh(user)

    logger.info(
        "supabase_profile_sync_complete uid_hash=%s onboarding_completed=%s",
        uid_hash,
        bool(user.onboarding_completed),
    )
    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Enforce admin role for Placement Cell endpoints."""
    if current_user.user_role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Placement Cell admin privileges required.",
        )
    return current_user
