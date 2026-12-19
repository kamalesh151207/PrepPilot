from typing import List
from pydantic import BaseModel, Field


class SkillGapResponse(BaseModel):
    id: str
    role: str
    skill: str
    current_level: int
    required_level: int
    gap: int
    importance: str
    is_verified: bool
    recommended_action: str


class SkillAssessRequest(BaseModel):
    role: str = Field(..., min_length=2, max_length=128)


class AddSkillToPlanRequest(BaseModel):
    skill: str = Field(..., min_length=1, max_length=128)
    role: str = Field(..., min_length=2, max_length=128)
    day: str = Field("Wednesday", min_length=3, max_length=16)


class SkillGapOverviewResponse(BaseModel):
    role: str
    gaps: List[SkillGapResponse]
    missing_skills_ranked: List[SkillGapResponse]
