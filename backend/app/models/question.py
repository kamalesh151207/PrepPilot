from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.user import generate_uuid


class QuestionBank(Base):
    __tablename__ = "question_bank"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    question = Column(Text, nullable=False)
    category = Column(String(32), nullable=False, index=True)  # Aptitude | Coding | Technical | HR
    topic = Column(String(128), nullable=False, index=True)
    difficulty = Column(String(32), nullable=False, index=True)  # easy | medium | hard
    role = Column(String(128), nullable=False, index=True)
    company_tag = Column(String(128), nullable=True, index=True)
    explanation = Column(Text, nullable=False)
    source_reference = Column(String(255), nullable=True)


class QuestionAttempt(Base):
    __tablename__ = "question_attempts"
    __table_args__ = (UniqueConstraint("user_id", "question_id", name="uq_user_question"),)

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    question_id = Column(
        String(36), ForeignKey("question_bank.id", ondelete="CASCADE"), nullable=False, index=True
    )
    bookmarked = Column(Boolean, nullable=False, default=False)
    completed = Column(Boolean, nullable=False, default=False)
    user_notes = Column(Text, nullable=True)
    attempted_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    user = relationship("User", back_populates="question_attempts")
    question = relationship("QuestionBank")
