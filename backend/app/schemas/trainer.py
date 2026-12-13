from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class TrainerBase(BaseModel):
    user_id: int = Field(..., gt=0)
    specialization: str | None = Field(default=None, max_length=200)
    experience_years: int | None = Field(default=None, ge=0, le=60)
    is_active: bool = True


class TrainerCreate(TrainerBase):
    pass


class TrainerUpdate(BaseModel):
    specialization: str | None = Field(default=None, max_length=200)
    experience_years: int | None = Field(default=None, ge=0, le=60)
    is_active: bool | None = None


class TrainerOut(TrainerBase):
    id: int
    gym_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)