from datetime import datetime
from typing import List
from pydantic import BaseModel


class BadgeResponse(BaseModel):
    id: str
    badge_type: str
    title: str
    description: str
    earned_at: datetime

    model_config = {"from_attributes": True}


class ProgressRecordResponse(BaseModel):
    id: str
    metric: str
    value: float
    recorded_at: datetime

    model_config = {"from_attributes": True}


class ProgressOverviewResponse(BaseModel):
    streak_days: int
    weekly_goal_percent: int
    badges: List[BadgeResponse]
    resume_history: List[ProgressRecordResponse]
    interview_history: List[ProgressRecordResponse]
