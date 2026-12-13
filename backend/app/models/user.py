import datetime
from enum import Enum as PyEnum
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.gym import Gym
    from app.models.member import Member
    from app.models.trainer import Trainer


class UserRole(str, PyEnum):
    """Fixed platform roles. Stored as a plain String column so Alembic
    autogenerate stays simple (no native PostgreSQL ENUM type to manage)."""

    SUPER_ADMIN = "SUPER_ADMIN"
    GYM_ADMIN = "GYM_ADMIN"
    TRAINER = "TRAINER"
    CUSTOMER = "CUSTOMER"


class User(Base):
    """Platform user, scoped to a single gym (gym_id).

    SUPER_ADMIN users have gym_id = None (platform-wide). All other roles
    require a gym_id. The active gym is always derived from
    ``current_user.gym_id`` — never trusted from frontend input.
    """

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    gym_id: Mapped[int | None] = mapped_column(
        ForeignKey("gyms.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
        comment="NULL only for SUPER_ADMIN; tenant isolation key",
    )
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    role: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    gym: Mapped["Gym | None"] = relationship(back_populates="users")
    member_profile: Mapped["Member | None"] = relationship(
        back_populates="user", uselist=False
    )
    trainer_profile: Mapped["Trainer | None"] = relationship(
        back_populates="user", uselist=False
    )

    @property
    def is_super_admin(self) -> bool:
        return self.role == UserRole.SUPER_ADMIN

    @property
    def is_gym_admin(self) -> bool:
        return self.role == UserRole.GYM_ADMIN

    @property
    def is_trainer(self) -> bool:
        return self.role == UserRole.TRAINER

    @property
    def is_customer(self) -> bool:
        return self.role == UserRole.CUSTOMER

    def __repr__(self) -> str:  # pragma: no cover
        return f"<User id={self.id} email={self.email!r} role={self.role}>"