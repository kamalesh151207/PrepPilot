from typing import Dict, List
from pydantic import BaseModel


class ScoreBucket(BaseModel):
    range: str
    count: int


class WeakSkillStat(BaseModel):
    skill: str
    avg_gap: float
    student_count: int


class AdminOverviewResponse(BaseModel):
    total_students: int
    onboarded_students: int
    resumes_analyzed: int
    interviews_completed: int
    avg_resume_score: float
    avg_interview_score: float
    avg_weekly_completion_pct: float
    resume_score_distribution: List[ScoreBucket]
    weak_skill_areas: List[WeakSkillStat]
    role_breakdown: Dict[str, int]
