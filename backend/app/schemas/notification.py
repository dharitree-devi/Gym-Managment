from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.notification import NotificationCategory


class NotificationCreate(BaseModel):
    user_id: int = Field(..., gt=0)
    title: str = Field(..., min_length=1, max_length=160)
    message: str = Field(..., min_length=1, max_length=4000)
    category: NotificationCategory = NotificationCategory.SYSTEM
    send_email: bool = False


class NotificationOut(BaseModel):
    id: int
    gym_id: int
    user_id: int
    title: str
    message: str
    category: str
    is_read: bool
    read_at: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class EmailSendRequest(BaseModel):
    recipient_email: EmailStr
    subject: str = Field(..., min_length=1, max_length=255)
    body: str = Field(..., min_length=1, max_length=10000)


class EmailLogOut(BaseModel):
    id: int
    gym_id: int
    recipient_user_id: int | None
    recipient_email: str
    subject: str
    body: str
    provider: str
    status: str
    error_message: str | None
    sent_at: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
