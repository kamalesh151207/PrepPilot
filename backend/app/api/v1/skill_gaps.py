from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.plan import PlanTask
from app.models.skill import SkillGap
from app.models.user import User
from app.schemas.plan import PlanTaskResponse
from app.schemas.skill import (
    AddSkillToPlanRequest,
    SkillAssessRequest,
    SkillGapOverviewResponse,
    SkillGapResponse,
)
from app.services.plan_service import current_week_start
from app.services.skill_service import compute_and_save_skill_gaps

router = APIRouter(prefix="/skill-gaps", tags=["Skill Gaps"])


def _to_gap_response(g: SkillGap) -> SkillGapResponse:
    return SkillGapResponse(
        id=g.id,
        role=g.role,
        skill=g.skill,
        current_level=g.current_level,
        required_level=g.required_level,
        gap=max(0, g.required_level - g.current_level),
        importance=g.importance,
        is_verified=g.is_verified,
        recommended_action=g.recommended_action or "",
    )


@router.get("", response_model=SkillGapOverviewResponse)
def get_skill_gaps(
    role: str = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve skill gaps for the requested or user's target role."""
    target_role = role or current_user.target_role or "Web Developer"
    rows = (
        db.query(SkillGap)
        .filter(SkillGap.user_id == current_user.id, SkillGap.role == target_role)
        .all()
    )
    if not rows:
        rows = compute_and_save_skill_gaps(db, current_user, target_role)

    responses = [_to_gap_response(r) for r in rows]
    ranked = sorted(
        [r for r in responses if r.gap > 0],
        key=lambda x: (x.importance == "critical", x.gap),
        reverse=True,
    )
    return SkillGapOverviewResponse(
        role=target_role,
        gaps=responses,
        missing_skills_ranked=ranked,
    )


@router.post("/assess", response_model=SkillGapOverviewResponse)
def assess_skill_gaps(
    payload: SkillAssessRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Recompute role-specific skill gaps from current user skills."""
    rows = compute_and_save_skill_gaps(db, current_user, payload.role)
    responses = [_to_gap_response(r) for r in rows]
    ranked = sorted(
        [r for r in responses if r.gap > 0],
        key=lambda x: (x.importance == "critical", x.gap),
        reverse=True,
    )
    return SkillGapOverviewResponse(
        role=payload.role,
        gaps=responses,
        missing_skills_ranked=ranked,
    )


@router.post("/add-to-plan", response_model=PlanTaskResponse)
def add_skill_to_weekly_plan(
    payload: AddSkillToPlanRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Persist a selected missing skill as an actionable task in the user's weekly plan."""
    task = PlanTask(
        user_id=current_user.id,
        week_start=current_week_start(),
        day=payload.day,
        title=f"Practice {payload.skill} for {payload.role}",
        description=f"Focused skill-gap session to strengthen {payload.skill} toward {payload.role} readiness.",
        duration_minutes=45,
        related_skill=payload.skill,
        feature_link="/dashboard/questions",
        priority="high",
        done=False,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task
