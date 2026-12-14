import datetime
from decimal import Decimal
from enum import Enum as PyEnum
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.member import Member
    from app.models.membership import Membership


class PaymentMethod(str, PyEnum):
    """Supported payment tender methods."""

    CASH = "CASH"
    CARD_POS = "CARD_POS"
    BANK_TRANSFER = "BANK_TRANSFER"
    UPI = "UPI"
    ONLINE_SANDBOX = "ONLINE_SANDBOX"


class PaymentSource(str, PyEnum):
    """Channel through which payment was captured."""

    MANUAL = "MANUAL"
    ONLINE_SANDBOX = "ONLINE_SANDBOX"


class PaymentStatus(str, PyEnum):
    """Payment lifecycle statuses."""

    PENDING = "PENDING"
    PAID = "PAID"
    FAILED = "FAILED"
    REFUNDED = "REFUNDED"


class Payment(Base):
    """Gym-scoped payment record using NUMERIC money and UTC timestamps."""

    __tablename__ = "payments"
    __table_args__ = (
        UniqueConstraint(
            "gym_id", "idempotency_key", name="uq_payments_gym_idempotency"
        ),
        CheckConstraint("amount > 0", name="ck_payments_amount_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    gym_id: Mapped[int] = mapped_column(
        ForeignKey("gyms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        comment="Tenant isolation key",
    )
    member_id: Mapped[int] = mapped_column(
        ForeignKey("members.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    membership_id: Mapped[int | None] = mapped_column(
        ForeignKey("memberships.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    recorded_by_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(10), default="USD", nullable=False)
    payment_method: Mapped[str] = mapped_column(String(30), nullable=False)
    payment_source: Mapped[str] = mapped_column(
        String(30), default=PaymentSource.MANUAL.value, nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(30), default=PaymentStatus.PAID.value, nullable=False, index=True
    )
    reference_no: Mapped[str | None] = mapped_column(
        String(120), nullable=True, index=True
    )
    idempotency_key: Mapped[str | None] = mapped_column(String(128), nullable=True)
    gateway_order_id: Mapped[str | None] = mapped_column(
        String(128), nullable=True, index=True
    )
    gateway_payment_id: Mapped[str | None] = mapped_column(
        String(128), nullable=True, index=True
    )
    paid_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    refunded_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    member: Mapped["Member"] = relationship()
    membership: Mapped["Membership | None"] = relationship()


class WebhookEvent(Base):
    """Idempotency ledger for verified payment gateway webhook deliveries."""

    __tablename__ = "webhook_events"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    gym_id: Mapped[int] = mapped_column(
        ForeignKey("gyms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        comment="Tenant isolation key",
    )
    event_id: Mapped[str] = mapped_column(
        String(128), unique=True, index=True, nullable=False
    )
    provider: Mapped[str] = mapped_column(String(50), nullable=False)
    event_type: Mapped[str] = mapped_column(String(80), nullable=False)
    gateway_order_id: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    payload_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    processed_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
