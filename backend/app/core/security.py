import json
import logging
from typing import Any, Dict, Optional

import firebase_admin
from firebase_admin import auth as firebase_auth
from firebase_admin import credentials
from fastapi import HTTPException, status
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_firebase_app: Optional[firebase_admin.App] = None
_has_service_account: bool = False


def init_firebase() -> Optional[firebase_admin.App]:
    """Initialize Firebase Admin SDK if credentials or projectId are provided."""
    global _firebase_app, _has_service_account
    if _firebase_app is not None:
        return _firebase_app

    if firebase_admin._apps:
        _firebase_app = firebase_admin.get_app()
        return _firebase_app

    settings = get_settings()

    try:
        if settings.FIREBASE_CREDENTIALS_JSON:
            cred_dict = json.loads(settings.FIREBASE_CREDENTIALS_JSON)
            cred = credentials.Certificate(cred_dict)
            _firebase_app = firebase_admin.initialize_app(
                cred,
                {"storageBucket": settings.FIREBASE_STORAGE_BUCKET}
                if settings.FIREBASE_STORAGE_BUCKET
                else None,
            )
            _has_service_account = True
            logger.info("Firebase Admin initialized from FIREBASE_CREDENTIALS_JSON")
        elif settings.FIREBASE_CREDENTIALS_PATH:
            cred = credentials.Certificate(settings.FIREBASE_CREDENTIALS_PATH)
            _firebase_app = firebase_admin.initialize_app(
                cred,
                {"storageBucket": settings.FIREBASE_STORAGE_BUCKET}
                if settings.FIREBASE_STORAGE_BUCKET
                else None,
            )
            _has_service_account = True
            logger.info("Firebase Admin initialized from FIREBASE_CREDENTIALS_PATH")
        elif settings.FIREBASE_PROJECT_ID:
            _firebase_app = firebase_admin.initialize_app(
                options={"projectId": settings.FIREBASE_PROJECT_ID}
            )
            _has_service_account = False
            logger.info("Firebase Admin initialized with projectId only")
    except Exception as exc:
        logger.error("Failed to initialize Firebase Admin: %s", exc)
        _firebase_app = None

    return _firebase_app


def verify_firebase_token(id_token: str) -> Dict[str, Any]:
    """Verify a Firebase ID token and return decoded claims."""
    app = init_firebase()
    if app is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Firebase Admin SDK is not configured on the backend. "
                "Set FIREBASE_CREDENTIALS_PATH or FIREBASE_CREDENTIALS_JSON."
            ),
        )

    try:
        if _has_service_account:
            decoded = firebase_auth.verify_id_token(id_token, app=app, clock_skew_seconds=5)
        else:
            settings = get_settings()
            decoded = google_id_token.verify_firebase_token(
                id_token,
                google_requests.Request(),
                audience=settings.FIREBASE_PROJECT_ID,
                clock_skew_in_seconds=5,
            )
        return decoded
    except firebase_auth.ExpiredIdTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired. Please sign in again.",
        )
    except firebase_auth.RevokedIdTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has been revoked.",
        )
    except Exception as exc:
        logger.warning("Firebase token verification failed (%s): %s", type(exc).__name__, exc)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        )
