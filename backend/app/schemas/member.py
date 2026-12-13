from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class MemberBase(BaseModel):
    user_id: int = Field(..., gt=0)
    membership_plan: str = Field(..., min_length=1, max_length=100)
    membership_start: datetime
    membership_end: datetime | None = None
    is_active: bool = True


class MemberCreate(MemberBase):
    pass


class MemberUpdate(BaseModel):
    membership_plan: str | None = Field(default=None, min_length=1, max_length=100)
    membership_start: datetime | None = None
    membership_end: datetime | None = None
    is_active: bool | None = None


class MemberOut(MemberBase):
    id: int
    gym_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)