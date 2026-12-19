from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.user import UserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/verify", response_model=UserResponse)
def verify_and_sync_user(current_user: User = Depends(get_current_user)):
    """Verify Firebase ID token and return or create the user record."""
    return current_user


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Retrieve the authenticated user's profile."""
    return current_user
