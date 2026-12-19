from datetime import date
from sqlalchemy import Boolean, Column, Date, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.user import generate_uuid


class PlanTask(Base):
    __tablename__ = "plan_tasks"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    week_start = Column(Date, nullable=False, index=True, default=date.today)
    day = Column(String(16), nullable=False)  # Monday .. Sunday
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False, default="")
    duration_minutes = Column(Integer, nullable=False, default=45)
    related_skill = Column(String(128), nullable=True)
    feature_link = Column(String(255), nullable=False, default="/dashboard/interview")
    priority = Column(String(16), nullable=False, default="medium")  # high | medium | low
    done = Column(Boolean, nullable=False, default=False)

    user = relationship("User", back_populates="plan_tasks")
