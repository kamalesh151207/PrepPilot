from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class UserSkillInput(BaseModel):
    skill: str = Field(..., min_length=1, max_length=128)
    category: Optional[str] = Field(None, max_length=64)
    self_assessed_level: int = Field(50, ge=0, le=100)


class UserSkillResponse(BaseModel):
    id: str
    skill: str
    category: Optional[str] = None
    self_assessed_level: int
    assessed_level: Optional[int] = None

    model_config = {"from_attributes": True}


class UserResponse(BaseModel):
    id: str
    firebase_uid: str
    name: str
    email: str
    photo_url: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    bio: Optional[str] = None
    college: Optional[str] = None
    degree: Optional[str] = None
    department: Optional[str] = None
    year: Optional[str] = None
    graduation_year: Optional[str] = None
    target_role: Optional[str] = None
    career_objective: Optional[str] = None
    preferred_roles: Optional[List[str]] = None
    interests: Optional[List[str]] = None
    target_companies: Optional[List[str]] = None
    preparation_goals: Optional[str] = None
    weekly_hours: int
    onboarding_completed: bool
    user_role: str
    notifications_enabled: bool
    theme_preference: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    skills: List[UserSkillResponse] = []

    model_config = {"from_attributes": True}


class OnboardingPayload(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    photo_url: Optional[str] = Field(None, max_length=1024)
    phone: Optional[str] = Field(None, max_length=32)
    location: Optional[str] = Field(None, max_length=128)
    bio: Optional[str] = Field(None, max_length=1000)
    college: str = Field(..., min_length=2, max_length=255)
    degree: str = Field(..., min_length=2, max_length=128)
    department: Optional[str] = Field(None, max_length=128)
    year: str = Field(..., min_length=1, max_length=32)
    graduation_year: Optional[str] = Field(None, max_length=16)
    target_role: str = Field(..., min_length=2, max_length=128)
    career_objective: Optional[str] = Field(None, max_length=1000)
    preferred_roles: Optional[List[str]] = None
    interests: Optional[List[str]] = None
    target_companies: Optional[List[str]] = None
    preparation_goals: Optional[str] = Field(None, max_length=1000)
    skills: List[UserSkillInput] = []
    weekly_hours: int = Field(10, ge=1, le=80)
    onboarding_completed: bool = True


class SettingsUpdatePayload(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    photo_url: Optional[str] = Field(None, max_length=1024)
    phone: Optional[str] = Field(None, max_length=32)
    location: Optional[str] = Field(None, max_length=128)
    bio: Optional[str] = Field(None, max_length=1000)
    college: Optional[str] = Field(None, max_length=255)
    degree: Optional[str] = Field(None, max_length=128)
    department: Optional[str] = Field(None, max_length=128)
    year: Optional[str] = Field(None, max_length=32)
    graduation_year: Optional[str] = Field(None, max_length=16)
    target_role: Optional[str] = Field(None, max_length=128)
    career_objective: Optional[str] = Field(None, max_length=1000)
    preferred_roles: Optional[List[str]] = None
    interests: Optional[List[str]] = None
    target_companies: Optional[List[str]] = None
    preparation_goals: Optional[str] = Field(None, max_length=1000)
    weekly_hours: Optional[int] = Field(None, ge=1, le=80)
    skills: Optional[List[UserSkillInput]] = None
    notifications_enabled: Optional[bool] = None
    theme_preference: Optional[str] = Field(None, pattern="^(light|dark|system)$")
