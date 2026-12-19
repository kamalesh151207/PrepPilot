from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.plan import PlanTask
from app.models.progress import Badge, ProgressRecord
from app.models.user import User
from app.schemas.progress import ProgressOverviewResponse
from app.services.badge_service import compute_streak_days, evaluate_user_badges
from app.services.plan_service import current_week_start

router = APIRouter(prefix="/progress", tags=["Progress & Badges"])


@router.get("", response_model=ProgressOverviewResponse)
def get_progress_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return user's preparation streaks, weekly goal progress, badges, and score history."""
    evaluate_user_badges(db, current_user.id)

    week_start = current_week_start()
    tasks = (
        db.query(PlanTask)
        .filter(PlanTask.user_id == current_user.id, PlanTask.week_start == week_start)
        .all()
    )
    weekly_goal_pct = (
        int(round((sum(1 for t in tasks if t.done) / len(tasks)) * 100)) if tasks else 0
    )

    badges = (
        db.query(Badge)
        .filter(Badge.user_id == current_user.id)
        .order_by(Badge.earned_at.desc())
        .all()
    )
    resume_history = (
        db.query(ProgressRecord)
        .filter(
            ProgressRecord.user_id == current_user.id,
            ProgressRecord.metric == "resume_score",
        )
        .order_by(ProgressRecord.recorded_at.asc())
        .all()
    )
    interview_history = (
        db.query(ProgressRecord)
        .filter(
            ProgressRecord.user_id == current_user.id,
            ProgressRecord.metric == "interview_score",
        )
        .order_by(ProgressRecord.recorded_at.asc())
        .all()
    )

    return ProgressOverviewResponse(
        streak_days=compute_streak_days(db, current_user.id),
        weekly_goal_percent=weekly_goal_pct,
        badges=badges,
        resume_history=resume_history,
        interview_history=interview_history,
    )
