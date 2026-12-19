from collections import defaultdict
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.interview import InterviewSession
from app.models.plan import PlanTask
from app.models.progress import Badge, ProgressRecord
from app.models.resume import Resume, ResumeAnalysis
from app.models.user import User
from app.schemas.dashboard import (
    ActivityItem,
    DashboardResponse,
    NextBestAction,
    ScorePoint,
)
from app.services.plan_service import current_week_start

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def _streak_from_records(records: list[ProgressRecord]) -> int:
    if not records:
        return 0
    active_dates = sorted(
        {r.recorded_at.date() for r in records if r.recorded_at is not None},
        reverse=True,
    )
    if not active_dates:
        return 0
    today = datetime.now(timezone.utc).date()
    if active_dates[0] < today - timedelta(days=1):
        return 0
    streak = 1
    for idx in range(1, len(active_dates)):
        if active_dates[idx - 1] - active_dates[idx] == timedelta(days=1):
            streak += 1
        else:
            break
    return streak


def _profile_completion(user: User) -> int:
    checks = [
        bool(user.name),
        bool(user.college),
        bool(user.degree),
        bool(user.department),
        bool(user.year),
        bool(user.target_role),
        bool(user.career_objective),
        bool(user.location),
        bool(user.skills),
    ]
    return int(round((sum(checks) / len(checks)) * 100))


@router.get("", response_model=DashboardResponse)
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return personalized dashboard metrics backed strictly by database records."""
    latest_analysis = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.user_id == current_user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .first()
    )
    has_resume = (
        latest_analysis is not None
        or db.query(Resume.id).filter(Resume.user_id == current_user.id).first() is not None
    )

    completed_interviews = (
        db.query(InterviewSession.total_score)
        .filter(
            InterviewSession.user_id == current_user.id,
            InterviewSession.status == "completed",
            InterviewSession.total_score.isnot(None),
        )
        .all()
    )
    avg_interview_score = (
        round(
            sum(row[0] for row in completed_interviews) / len(completed_interviews),
            2,
        )
        if completed_interviews
        else None
    )

    week_start = current_week_start()
    tasks = (
        db.query(PlanTask)
        .filter(PlanTask.user_id == current_user.id, PlanTask.week_start == week_start)
        .all()
    )
    tasks_completed = sum(1 for t in tasks if t.done)

    records = (
        db.query(ProgressRecord)
        .filter(ProgressRecord.user_id == current_user.id)
        .order_by(ProgressRecord.recorded_at.asc())
        .all()
    )
    by_date = defaultdict(dict)
    for rec in records:
        d_str = rec.recorded_at.strftime("%b %d")
        if rec.metric == "resume_score":
            by_date[d_str]["resume_score"] = int(rec.value)
        elif rec.metric == "interview_score":
            by_date[d_str]["interview_score"] = round(float(rec.value), 1)

    score_history = [
        ScorePoint(
            date=d,
            resume_score=vals.get("resume_score"),
            interview_score=vals.get("interview_score"),
        )
        for d, vals in by_date.items()
    ]

    recent_activities: list[ActivityItem] = []
    for rec in reversed(records[-5:]):
        if rec.metric == "resume_score":
            title = f"Analyzed resume — scored {int(rec.value)}/100"
            cat = "Resume"
        elif rec.metric == "interview_score":
            title = f"Completed mock interview — {round(float(rec.value), 1)}/10"
            cat = "Interview"
        else:
            title = "Completed weekly preparation task"
            cat = "Weekly Plan"
        recent_activities.append(
            ActivityItem(
                title=title,
                category=cat,
                timestamp=rec.recorded_at.strftime("%b %d, %H:%M"),
            )
        )

    if not has_resume:
        next_action = NextBestAction(
            title="Upload your resume to begin",
            description="Get your baseline ATS score, role alignment, and AI bullet rewrites in under a minute.",
            cta_label="Analyze Resume",
            href="/dashboard/resume",
        )
    elif len(completed_interviews) == 0:
        next_action = NextBestAction(
            title="Take your first mock interview",
            description=f"Practice {current_user.target_role or 'role-specific'} questions with instant AI evaluation.",
            cta_label="Start Interview",
            href="/dashboard/interview",
        )
    elif tasks and tasks_completed < len(tasks):
        pending_task = next(t for t in tasks if not t.done)
        next_action = NextBestAction(
            title=pending_task.title,
            description=pending_task.description,
            cta_label="Open Weekly Plan",
            href="/dashboard/weekly-plan",
        )
    else:
        next_action = NextBestAction(
            title="Practice high-impact questions",
            description="Sharpen your speed and accuracy in the curated Question Bank.",
            cta_label="Explore Question Bank",
            href="/dashboard/questions",
        )

    badges = (
        db.query(Badge)
        .filter(Badge.user_id == current_user.id)
        .order_by(Badge.earned_at.desc())
        .limit(4)
        .all()
    )

    return DashboardResponse(
        user_name=current_user.name or "Student",
        target_role=current_user.target_role,
        profile_completion_pct=_profile_completion(current_user),
        streak_days=_streak_from_records(records),
        latest_resume_score=latest_analysis.overall_score if latest_analysis else None,
        average_interview_score=avg_interview_score,
        total_interviews=len(completed_interviews),
        weekly_tasks_completed=tasks_completed,
        weekly_tasks_total=len(tasks),
        has_resume=has_resume,
        score_history=score_history,
        next_best_action=next_action,
        weekly_plan_preview=tasks[:4],
        recent_badges=badges,
        recent_activities=recent_activities,
    )
