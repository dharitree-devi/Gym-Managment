from pydantic import BaseModel, ConfigDict, EmailStr, Field


class GymBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    logo_url: str | None = Field(default=None, max_length=500)
    logo_storage_key: str | None = Field(default=None, max_length=500)
    address: str | None = None
    contact_email: EmailStr | None = None
    contact_phone: str | None = Field(default=None, max_length=50)
    is_active: bool = True


class GymCreate(GymBase):
    pass


class GymUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    logo_url: str | None = Field(default=None, max_length=500)
    logo_storage_key: str | None = Field(default=None, max_length=500)
    address: str | None = None
    contact_email: EmailStr | None = None
    contact_phone: str | None = Field(default=None, max_length=50)
    is_active: bool | None = None


class GymOut(GymBase):
    id: int
    created_at: str
    updated_at: str

    model_config = ConfigDict(from_attributes=True)