from typing import List, Optional
from pydantic import BaseModel

from app.schemas.plan import PlanTaskResponse
from app.schemas.progress import BadgeResponse


class ScorePoint(BaseModel):
    date: str
    resume_score: Optional[int] = None
    interview_score: Optional[float] = None


class NextBestAction(BaseModel):
    title: str
    description: str
    cta_label: str
    href: str


class ActivityItem(BaseModel):
    title: str
    category: str
    timestamp: str


class DashboardResponse(BaseModel):
    user_name: str
    target_role: Optional[str] = None
    profile_completion_pct: int = 0
    streak_days: int
    latest_resume_score: Optional[int] = None
    average_interview_score: Optional[float] = None
    total_interviews: int
    weekly_tasks_completed: int
    weekly_tasks_total: int
    has_resume: bool
    score_history: List[ScorePoint]
    next_best_action: NextBestAction
    weekly_plan_preview: List[PlanTaskResponse]
    recent_badges: List[BadgeResponse]
    recent_activities: List[ActivityItem] = []
