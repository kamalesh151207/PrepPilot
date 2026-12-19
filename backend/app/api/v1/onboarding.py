from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.skill import UserSkill
from app.models.user import User
from app.schemas.user import OnboardingPayload, UserResponse
from app.services.plan_service import generate_weekly_plan_for_user
from app.services.skill_service import compute_and_save_skill_gaps

router = APIRouter(prefix="/onboarding", tags=["Onboarding"])


@router.get("", response_model=UserResponse)
def get_onboarding(current_user: User = Depends(get_current_user)):
    """Retrieve current onboarding state."""
    return current_user


def _apply_onboarding(db: Session, user: User, payload: OnboardingPayload) -> User:
    if payload.name:
        user.name = payload.name
    if payload.photo_url is not None:
        user.photo_url = payload.photo_url
    if payload.phone is not None:
        user.phone = payload.phone
    if payload.location is not None:
        user.location = payload.location
    if payload.bio is not None:
        user.bio = payload.bio
    user.college = payload.college
    user.degree = payload.degree
    if payload.department is not None:
        user.department = payload.department
    user.year = payload.year
    if payload.graduation_year is not None:
        user.graduation_year = payload.graduation_year
    user.target_role = payload.target_role
    if payload.career_objective is not None:
        user.career_objective = payload.career_objective
    if payload.preferred_roles is not None:
        user.preferred_roles = payload.preferred_roles
    if payload.interests is not None:
        user.interests = payload.interests
    if payload.target_companies is not None:
        user.target_companies = payload.target_companies
    if payload.preparation_goals is not None:
        user.preparation_goals = payload.preparation_goals
    user.weekly_hours = payload.weekly_hours
    user.onboarding_completed = payload.onboarding_completed

    # Replace user skills
    db.query(UserSkill).filter(UserSkill.user_id == user.id).delete()
    for item in payload.skills:
        db.add(
            UserSkill(
                user_id=user.id,
                skill=item.skill,
                category=item.category,
                self_assessed_level=item.self_assessed_level,
            )
        )

    db.commit()
    db.refresh(user)

    if payload.onboarding_completed:
        compute_and_save_skill_gaps(db, user, user.target_role)
        generate_weekly_plan_for_user(db, user, force_regenerate=False)

    return user


@router.post("", response_model=UserResponse)
def save_onboarding(
    payload: OnboardingPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Save onboarding data and mark onboarding complete."""
    return _apply_onboarding(db, current_user, payload)


@router.put("", response_model=UserResponse)
def update_onboarding(
    payload: OnboardingPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update partial or complete onboarding progress (resumable)."""
    return _apply_onboarding(db, current_user, payload)
