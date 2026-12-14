from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

ManualPaymentMethod = Literal["CASH", "CARD_POS", "BANK_TRANSFER", "UPI"]
WebhookEventType = Literal["payment.captured", "payment.failed"]


class ManualPaymentCreate(BaseModel):
    member_id: int = Field(..., gt=0)
    membership_id: int | None = Field(default=None, gt=0)
    amount: Decimal = Field(..., gt=Decimal("0.00"), max_digits=10, decimal_places=2)
    currency: str = Field(default="USD", min_length=3, max_length=10)
    payment_method: ManualPaymentMethod
    reference_no: str | None = Field(default=None, max_length=120)
    idempotency_key: str | None = Field(default=None, min_length=1, max_length=128)
    paid_at: datetime | None = None
    notes: str | None = Field(default=None, max_length=1000)

    @field_validator("currency")
    @classmethod
    def normalize_currency(cls, value: str) -> str:
        return value.strip().upper()


class PaymentRefundRequest(BaseModel):
    reason: str | None = Field(default=None, max_length=500)


class PaymentOut(BaseModel):
    id: int
    gym_id: int
    member_id: int
    membership_id: int | None
    recorded_by_user_id: int | None
    amount: Decimal
    currency: str
    payment_method: str
    payment_source: str
    status: str
    reference_no: str | None
    idempotency_key: str | None
    gateway_order_id: str | None
    gateway_payment_id: str | None
    paid_at: datetime | None
    refunded_at: datetime | None
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OnlineCheckoutCreate(BaseModel):
    member_id: int | None = Field(default=None, gt=0)
    plan_id: int | None = Field(default=None, gt=0)
    membership_id: int | None = Field(default=None, gt=0)
    currency: str = Field(default="USD", min_length=3, max_length=10)
    idempotency_key: str | None = Field(default=None, min_length=1, max_length=128)

    @field_validator("currency")
    @classmethod
    def normalize_currency(cls, value: str) -> str:
        return value.strip().upper()

    @model_validator(mode="after")
    def validate_target(self) -> "OnlineCheckoutCreate":
        if (self.plan_id is None) == (self.membership_id is None):
            raise ValueError("Specify exactly one of plan_id or membership_id")
        return self


class OnlineCheckoutOut(BaseModel):
    payment_id: int
    membership_id: int
    gym_id: int
    member_id: int
    provider: str
    gateway_order_id: str
    amount: Decimal
    currency: str
    status: str


class OnlineWebhookPayload(BaseModel):
    event_id: str = Field(..., min_length=1, max_length=128)
    event_type: WebhookEventType
    gateway_order_id: str = Field(..., min_length=1, max_length=128)
    gateway_payment_id: str | None = Field(default=None, max_length=128)
    amount: Decimal = Field(..., gt=Decimal("0.00"), max_digits=10, decimal_places=2)
    currency: str = Field(default="USD", min_length=3, max_length=10)

    @field_validator("currency")
    @classmethod
    def normalize_currency(cls, value: str) -> str:
        return value.strip().upper()


class WebhookAckOut(BaseModel):
    status: str
    event_id: str
    payment_id: int
    payment_status: str
