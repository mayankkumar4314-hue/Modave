from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class AddressSchema(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=7, max_length=25)
    address_line: str = Field(..., min_length=5, max_length=300)
    city: str = Field(..., min_length=2, max_length=100)
    state: str = Field(..., min_length=2, max_length=100)
    pin_code: str = Field(..., min_length=4, max_length=15)


class AddressOut(AddressSchema):
    id: int
    is_default: bool

    model_config = {"from_attributes": True}


class ProfileOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    phone: Optional[str] = None
    default_address: Optional[AddressOut] = None


class ProfileUpdate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    phone: Optional[str] = Field(None, max_length=25)
    address: Optional[AddressSchema] = None
