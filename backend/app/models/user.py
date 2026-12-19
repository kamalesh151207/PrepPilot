import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    firebase_uid = Column(String(128), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False, default="")
    email = Column(String(255), unique=True, nullable=False, index=True)
    photo_url = Column(String(1024), nullable=True)
    phone = Column(String(32), nullable=True)
    location = Column(String(128), nullable=True)
    bio = Column(Text, nullable=True)
    college = Column(String(255), nullable=True)
    degree = Column(String(128), nullable=True)
    department = Column(String(128), nullable=True)
    year = Column(String(32), nullable=True)
    graduation_year = Column(String(16), nullable=True)
    target_role = Column(String(128), nullable=True, index=True)
    career_objective = Column(Text, nullable=True)
    preferred_roles = Column(JSON, nullable=True)
    interests = Column(JSON, nullable=True)
    target_companies = Column(JSON, nullable=True)
    preparation_goals = Column(Text, nullable=True)
    weekly_hours = Column(Integer, nullable=False, default=10)
    onboarding_completed = Column(Boolean, nullable=False, default=False)
    user_role = Column(String(32), nullable=False, default="student")  # student | admin
    notifications_enabled = Column(Boolean, nullable=False, default=True)
    theme_preference = Column(String(16), nullable=False, default="system")
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=True,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    skills = relationship("UserSkill", back_populates="user", cascade="all, delete-orphan")
    resumes = relationship("Resume", back_populates="user", cascade="all, delete-orphan")
    resume_analyses = relationship(
        "ResumeAnalysis", back_populates="user", cascade="all, delete-orphan"
    )
    interview_sessions = relationship(
        "InterviewSession", back_populates="user", cascade="all, delete-orphan"
    )
    skill_gaps = relationship("SkillGap", back_populates="user", cascade="all, delete-orphan")
    plan_tasks = relationship("PlanTask", back_populates="user", cascade="all, delete-orphan")
    progress_records = relationship(
        "ProgressRecord", back_populates="user", cascade="all, delete-orphan"
    )
    badges = relationship("Badge", back_populates="user", cascade="all, delete-orphan")
    question_attempts = relationship(
        "QuestionAttempt", back_populates="user", cascade="all, delete-orphan"
    )
