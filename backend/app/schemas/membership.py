from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class MembershipPlanBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=2000)
    price: Decimal = Field(..., ge=Decimal("0.00"), max_digits=10, decimal_places=2)
    duration_days: int = Field(..., gt=0, le=3650)
    is_active: bool = True


class MembershipPlanCreate(MembershipPlanBase):
    pass


class MembershipPlanUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=2000)
    price: Decimal | None = Field(default=None, ge=Decimal("0.00"), max_digits=10, decimal_places=2)
    duration_days: int | None = Field(default=None, gt=0, le=3650)
    is_active: bool | None = None


class MembershipPlanOut(MembershipPlanBase):
    id: int
    gym_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MembershipCreate(BaseModel):
    member_id: int = Field(..., gt=0)
    plan_id: int = Field(..., gt=0)
    activate_immediately: bool = True
    start_at: datetime | None = None
    notes: str | None = Field(default=None, max_length=1000)


class MembershipRenew(BaseModel):
    plan_id: int | None = Field(default=None, gt=0)
    notes: str | None = Field(default=None, max_length=1000)


class MembershipOut(BaseModel):
    id: int
    gym_id: int
    member_id: int
    plan_id: int
    status: str
    price_snapshot: Decimal
    start_at: datetime | None
    end_at: datetime | None
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TrainerAssignmentCreate(BaseModel):
    trainer_id: int = Field(..., gt=0)
    member_id: int = Field(..., gt=0)
    notes: str | None = Field(default=None, max_length=1000)


class TrainerAssignmentOut(BaseModel):
    id: int
    gym_id: int
    trainer_id: int
    member_id: int
    is_active: bool
    assigned_at: datetime
    unassigned_at: datetime | None
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
