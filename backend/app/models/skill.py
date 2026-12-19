from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.user import generate_uuid


class UserSkill(Base):
    __tablename__ = "user_skills"
    __table_args__ = (UniqueConstraint("user_id", "skill", name="uq_user_skill"),)

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    skill = Column(String(128), nullable=False)
    category = Column(String(64), nullable=True)
    self_assessed_level = Column(Integer, nullable=False, default=50)  # 0-100
    assessed_level = Column(Integer, nullable=True)  # 0-100 when verified

    user = relationship("User", back_populates="skills")


class SkillGap(Base):
    __tablename__ = "skill_gaps"
    __table_args__ = (UniqueConstraint("user_id", "role", "skill", name="uq_user_role_skill"),)

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role = Column(String(128), nullable=False, index=True)
    skill = Column(String(128), nullable=False)
    current_level = Column(Integer, nullable=False, default=0)  # 0-100
    required_level = Column(Integer, nullable=False, default=75)  # 0-100
    importance = Column(String(32), nullable=False, default="high")  # critical | high | medium
    is_verified = Column(Boolean, nullable=False, default=False)
    recommended_action = Column(String(512), nullable=True)

    user = relationship("User", back_populates="skill_gaps")
