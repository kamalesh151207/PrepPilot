from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, String

from app.core.database import Base
from app.models.user import generate_uuid


class DeletedAccount(Base):
    """Tombstone record preventing deleted users' old tokens from re-provisioning accounts."""

    __tablename__ = "deleted_accounts"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    firebase_uid = Column(String(128), unique=True, nullable=False, index=True)
    deleted_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
