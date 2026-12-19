from datetime import date, timedelta
from typing import List
from sqlalchemy.orm import Session

from app.models.interview import InterviewSession
from app.models.plan import PlanTask
from app.models.resume import ResumeAnalysis
from app.models.skill import SkillGap
from app.models.user import User
from app.services.skill_service import compute_and_save_skill_gaps

DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


def current_week_start() -> date:
    today = date.today()
    return today - timedelta(days=today.weekday())


def generate_weekly_plan_for_user(
    db: Session, user: User, force_regenerate: bool = False
) -> List[PlanTask]:
    """
    Generate a realistic weekly preparation schedule respecting user.weekly_hours.
    Incorporates target role, resume score, skill gaps, and interview performance.
    """
    week_start = current_week_start()
    existing = (
        db.query(PlanTask)
        .filter(PlanTask.user_id == user.id, PlanTask.week_start == week_start)
        .all()
    )
    if existing and not force_regenerate:
        return existing

    if existing and force_regenerate:
        db.query(PlanTask).filter(
            PlanTask.user_id == user.id, PlanTask.week_start == week_start
        ).delete()
        db.commit()

    role = user.target_role or "Web Developer"
    budget_minutes = max(60, (user.weekly_hours or 10) * 60)

    # Gather context
    latest_analysis = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.user_id == user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .first()
    )
    gaps = (
        db.query(SkillGap)
        .filter(SkillGap.user_id == user.id, SkillGap.role == role)
        .all()
    )
    if not gaps:
        gaps = compute_and_save_skill_gaps(db, user, role)

    sorted_gaps = sorted(
        gaps, key=lambda g: max(0, g.required_level - g.current_level), reverse=True
    )

    completed_interviews = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.user_id == user.id,
            InterviewSession.status == "completed",
        )
        .all()
    )

    candidate_tasks = []

    # 1. Resume action if no resume or score < 75
    if not latest_analysis:
        candidate_tasks.append(
            (
                "Upload & Analyze Your Resume",
                f"Upload your PDF resume for {role} to get your baseline ATS score and bullet rewrites.",
                45,
                "Resume Optimization",
                "/dashboard/resume",
                "high",
            )
        )
    elif latest_analysis.overall_score < 78:
        candidate_tasks.append(
            (
                "Refine Weak Resume Bullets",
                f"Apply AI bullet-rewriting suggestions to lift your {latest_analysis.overall_score}/100 resume score.",
                45,
                "Resume Optimization",
                "/dashboard/resume",
                "high",
            )
        )

    # 2. Top skill gaps
    for gap in sorted_gaps[:3]:
        diff = max(0, gap.required_level - gap.current_level)
        if diff > 0:
            candidate_tasks.append(
                (
                    f"Close {gap.skill} Gap",
                    gap.recommended_action or f"Practice core {gap.skill} concepts for {role}.",
                    60,
                    gap.skill,
                    "/dashboard/skill-gaps",
                    "high" if gap.importance == "critical" else "medium",
                )
            )

    # 3. Mock interview practice
    avg_interview = (
        sum(s.total_score for s in completed_interviews if s.total_score is not None)
        / max(1, len(completed_interviews))
        if completed_interviews
        else None
    )
    candidate_tasks.append(
        (
            f"{role} Technical Mock Interview",
            (
                "Complete an 8-question technical mock interview and review missing concepts."
                if avg_interview is None or avg_interview < 7.5
                else "Challenge yourself with a hard-difficulty technical mock interview."
            ),
            45,
            "Technical Interview",
            "/dashboard/interview",
            "high",
        )
    )
    candidate_tasks.append(
        (
            "HR & Behavioral STAR Practice",
            "Practice structured STAR responses for common campus placement HR questions.",
            30,
            "Communication",
            "/dashboard/interview",
            "medium",
        )
    )

    # 4. Question bank practice
    candidate_tasks.append(
        (
            "Solve 10 Question Bank Problems",
            f"Practice Aptitude and {role} questions in the Question Bank with explanations.",
            60,
            "Problem Solving",
            "/dashboard/questions",
            "medium",
        )
    )
    candidate_tasks.append(
        (
            "Weekly Review & Re-Assessment",
            "Review completed tasks, check your progress chart, and re-run skill gap analysis.",
            30,
            "Review",
            "/dashboard",
            "low",
        )
    )

    # Fit tasks strictly within budget_minutes
    created_tasks: List[PlanTask] = []
    used_minutes = 0
    for idx, (title, desc, dur, skill, link, prio) in enumerate(candidate_tasks):
        if used_minutes + dur > budget_minutes:
            remaining = budget_minutes - used_minutes
            if remaining >= 25:
                dur = remaining
            else:
                break
        day = DAYS_OF_WEEK[idx % len(DAYS_OF_WEEK)]
        task = PlanTask(
            user_id=user.id,
            week_start=week_start,
            day=day,
            title=title,
            description=desc,
            duration_minutes=dur,
            related_skill=skill,
            feature_link=link,
            priority=prio,
            done=False,
        )
        db.add(task)
        created_tasks.append(task)
        used_minutes += dur

    db.commit()
    return created_tasks
