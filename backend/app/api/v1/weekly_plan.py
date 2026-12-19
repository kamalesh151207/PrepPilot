from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.plan import PlanTask
from app.models.progress import ProgressRecord
from app.models.user import User
from app.schemas.plan import (
    GeneratePlanRequest,
    PlanTaskResponse,
    PlanTaskUpdateRequest,
    WeeklyPlanResponse,
)
from app.services.badge_service import evaluate_user_badges
from app.services.plan_service import current_week_start, generate_weekly_plan_for_user

router = APIRouter(prefix="/weekly-plan", tags=["Weekly Plan"])


def _build_plan_response(user: User, tasks: list[PlanTask]) -> WeeklyPlanResponse:
    week_start = current_week_start()
    scheduled_minutes = sum(t.duration_minutes for t in tasks)
    completed_count = sum(1 for t in tasks if t.done)
    return WeeklyPlanResponse(
        week_start=week_start,
        weekly_hours_target=user.weekly_hours or 10,
        scheduled_minutes=scheduled_minutes,
        completed_count=completed_count,
        total_count=len(tasks),
        tasks=tasks,
    )


@router.get("", response_model=WeeklyPlanResponse)
def get_weekly_plan(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve (or initialize) the current week's personalized preparation plan."""
    tasks = generate_weekly_plan_for_user(db, current_user, force_regenerate=False)
    return _build_plan_response(current_user, tasks)


@router.post("/generate", response_model=WeeklyPlanResponse)
def regenerate_weekly_plan(
    payload: GeneratePlanRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate or regenerate the weekly plan."""
    tasks = generate_weekly_plan_for_user(
        db, current_user, force_regenerate=payload.force_regenerate
    )
    return _build_plan_response(current_user, tasks)


@router.patch("/tasks/{task_id}", response_model=PlanTaskResponse)
def update_plan_task(
    task_id: str,
    payload: PlanTaskUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update task completion status, day, duration, or priority."""
    task = (
        db.query(PlanTask)
        .filter(PlanTask.id == task_id, PlanTask.user_id == current_user.id)
        .first()
    )
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")

    was_done = task.done
    if payload.done is not None:
        task.done = payload.done
    if payload.day is not None:
        task.day = payload.day
    if payload.duration_minutes is not None:
        task.duration_minutes = payload.duration_minutes
    if payload.priority is not None:
        task.priority = payload.priority

    if not was_done and task.done:
        db.add(ProgressRecord(user_id=current_user.id, metric="task_completed", value=1.0))

    db.commit()
    db.refresh(task)

    evaluate_user_badges(db, current_user.id)
    return task
