from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class QRTokenRequest(BaseModel):
    member_id: int | None = Field(default=None, gt=0)


class QRTokenOut(BaseModel):
    qr_token: str
    jti: str
    gym_id: int
    member_id: int
    expires_at: datetime


class AttendanceCheckInRequest(BaseModel):
    qr_token: str = Field(..., min_length=10, max_length=2048)
    notes: str | None = Field(default=None, max_length=500)


class AttendanceCheckOutRequest(BaseModel):
    notes: str | None = Field(default=None, max_length=500)


class AttendanceOut(BaseModel):
    id: int
    gym_id: int
    member_id: int
    verified_by_user_id: int | None
    token_jti: str
    status: str
    check_in_at: datetime
    check_out_at: datetime | None
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
