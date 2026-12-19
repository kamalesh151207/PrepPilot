from datetime import date
from typing import List, Optional
from pydantic import BaseModel, Field


class PlanTaskResponse(BaseModel):
    id: str
    week_start: date
    day: str
    title: str
    description: str
    duration_minutes: int
    related_skill: Optional[str] = None
    feature_link: str
    priority: str
    done: bool

    model_config = {"from_attributes": True}


class PlanTaskUpdateRequest(BaseModel):
    done: Optional[bool] = None
    day: Optional[str] = None
    duration_minutes: Optional[int] = Field(None, ge=10, le=300)
    priority: Optional[str] = Field(None, pattern="^(high|medium|low)$")


class GeneratePlanRequest(BaseModel):
    force_regenerate: bool = False


class WeeklyPlanResponse(BaseModel):
    week_start: date
    weekly_hours_target: int
    scheduled_minutes: int
    completed_count: int
    total_count: int
    tasks: List[PlanTaskResponse]
