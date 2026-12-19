from collections import defaultdict
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.database import get_db
from app.models.interview import InterviewSession
from app.models.plan import PlanTask
from app.models.resume import ResumeAnalysis
from app.models.skill import SkillGap
from app.models.user import User
from app.schemas.admin import AdminOverviewResponse, ScoreBucket, WeakSkillStat

router = APIRouter(prefix="/admin", tags=["Placement Cell Admin"])


@router.get("/overview", response_model=AdminOverviewResponse)
def get_admin_overview(
    department: Optional[str] = Query(None),
    year: Optional[str] = Query(None),
    target_role: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    """
    Aggregated placement readiness overview for Placement Cell admins.
    Never exposes private student resumes or raw interview answers.
    """
    user_query = db.query(User).filter(User.user_role == "student")
    if department:
        user_query = user_query.filter(User.degree.ilike(f"%{department}%"))
    if year:
        user_query = user_query.filter(User.year == year)
    if target_role:
        user_query = user_query.filter(User.target_role == target_role)

    students = user_query.all()
    student_ids = [s.id for s in students]

    if not student_ids:
        return AdminOverviewResponse(
            total_students=0,
            onboarded_students=0,
            resumes_analyzed=0,
            interviews_completed=0,
            avg_resume_score=0.0,
            avg_interview_score=0.0,
            avg_weekly_completion_pct=0.0,
            resume_score_distribution=[],
            weak_skill_areas=[],
            role_breakdown={},
        )

    analyses = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.user_id.in_(student_ids))
        .all()
    )
    interviews = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.user_id.in_(student_ids),
            InterviewSession.status == "completed",
            InterviewSession.total_score.isnot(None),
        )
        .all()
    )
    tasks = db.query(PlanTask).filter(PlanTask.user_id.in_(student_ids)).all()
    gaps = db.query(SkillGap).filter(SkillGap.user_id.in_(student_ids)).all()

    avg_resume = (
        round(sum(a.overall_score for a in analyses) / len(analyses), 1)
        if analyses
        else 0.0
    )
    avg_interview = (
        round(sum(i.total_score for i in interviews) / len(interviews), 2)
        if interviews
        else 0.0
    )
    avg_completion = (
        round((sum(1 for t in tasks if t.done) / len(tasks)) * 100, 1)
        if tasks
        else 0.0
    )

    buckets = {"0-49": 0, "50-69": 0, "70-84": 0, "85-100": 0}
    for a in analyses:
        if a.overall_score < 50:
            buckets["0-49"] += 1
        elif a.overall_score < 70:
            buckets["50-69"] += 1
        elif a.overall_score < 85:
            buckets["70-84"] += 1
        else:
            buckets["85-100"] += 1

    skill_acc = defaultdict(list)
    for g in gaps:
        diff = max(0, g.required_level - g.current_level)
        if diff > 0:
            skill_acc[g.skill].append(diff)

    weak_skills = sorted(
        [
            WeakSkillStat(
                skill=skill,
                avg_gap=round(sum(vals) / len(vals), 1),
                student_count=len(vals),
            )
            for skill, vals in skill_acc.items()
        ],
        key=lambda x: x.avg_gap,
        reverse=True,
    )[:6]

    role_counts = defaultdict(int)
    for s in students:
        role_counts[s.target_role or "Unassigned"] += 1

    return AdminOverviewResponse(
        total_students=len(students),
        onboarded_students=sum(1 for s in students if s.onboarding_completed),
        resumes_analyzed=len(analyses),
        interviews_completed=len(interviews),
        avg_resume_score=avg_resume,
        avg_interview_score=avg_interview,
        avg_weekly_completion_pct=avg_completion,
        resume_score_distribution=[
            ScoreBucket(range=k, count=v) for k, v in buckets.items()
        ],
        weak_skill_areas=weak_skills,
        role_breakdown=dict(role_counts),
    )
