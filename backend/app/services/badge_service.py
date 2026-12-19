from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models.interview import InterviewSession
from app.models.plan import PlanTask
from app.models.progress import Badge, ProgressRecord
from app.models.resume import ResumeAnalysis


BADGE_DEFINITIONS = {
    "first_resume_analysis": (
        "First Resume Analysis",
        "Uploaded and analyzed your first resume with PrepPilot AI.",
    ),
    "first_mock_interview": (
        "First Mock Interview",
        "Completed your first AI mock interview session.",
    ),
    "resume_improvement_milestone": (
        "Resume Improvement Milestone",
        "Improved your resume ATS score by 10+ points compared to your baseline.",
    ),
    "weekly_goal_completed": (
        "Weekly Goal Completed",
        "Completed 100% of your scheduled tasks for the week.",
    ),
    "streak_7_days": (
        "7-Day Preparation Streak",
        "Maintained active placement preparation across 7 consecutive days.",
    ),
}


def award_badge_if_missing(db: Session, user_id: str, badge_type: str) -> bool:
    existing = (
        db.query(Badge)
        .filter(Badge.user_id == user_id, Badge.badge_type == badge_type)
        .first()
    )
    if existing:
        return False
    title, description = BADGE_DEFINITIONS.get(
        badge_type, (badge_type.replace("_", " ").title(), "Achievement unlocked.")
    )
    badge = Badge(
        user_id=user_id,
        badge_type=badge_type,
        title=title,
        description=description,
    )
    db.add(badge)
    db.commit()
    return True


def evaluate_user_badges(db: Session, user_id: str) -> None:
    """Check and award earned badges based on persisted user actions."""
    analyses = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.user_id == user_id)
        .order_by(ResumeAnalysis.created_at.asc())
        .all()
    )
    if analyses:
        award_badge_if_missing(db, user_id, "first_resume_analysis")
        if len(analyses) >= 2 and analyses[-1].overall_score - analyses[0].overall_score >= 10:
            award_badge_if_missing(db, user_id, "resume_improvement_milestone")

    completed_interviews = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.user_id == user_id,
            InterviewSession.status == "completed",
        )
        .count()
    )
    if completed_interviews >= 1:
        award_badge_if_missing(db, user_id, "first_mock_interview")

    tasks = db.query(PlanTask).filter(PlanTask.user_id == user_id).all()
    if tasks and all(t.done for t in tasks):
        award_badge_if_missing(db, user_id, "weekly_goal_completed")

    streak = compute_streak_days(db, user_id)
    if streak >= 7:
        award_badge_if_missing(db, user_id, "streak_7_days")


def compute_streak_days(db: Session, user_id: str) -> int:
    """Compute consecutive days with recorded progress activity."""
    records = (
        db.query(ProgressRecord.recorded_at)
        .filter(ProgressRecord.user_id == user_id)
        .order_by(ProgressRecord.recorded_at.desc())
        .all()
    )
    if not records:
        return 0

    active_dates = sorted(
        {r[0].date() for r in records if r[0] is not None}, reverse=True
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
