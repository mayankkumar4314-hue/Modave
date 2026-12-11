from datetime import datetime
from typing import List
from pydantic import BaseModel, Field, field_validator


class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=7, max_length=25)
    shipping_address: str = Field(..., min_length=5, max_length=300)
    city: str = Field(..., min_length=2, max_length=100)
    state: str = Field(..., min_length=2, max_length=100)
    pin_code: str = Field(..., min_length=4, max_length=15)

    @field_validator("customer_name", "shipping_address", "city", "state")
    @classmethod
    def strip_text(cls, v: str) -> str:
        cleaned = " ".join(v.strip().split())
        if not cleaned:
            raise ValueError("Field cannot be empty.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        digits = "".join(ch for ch in v if ch.isdigit())
        if len(digits) < 7 or len(digits) > 15:
            raise ValueError("Please enter a valid phone number.")
        return v.strip()

    @field_validator("pin_code")
    @classmethod
    def validate_pin(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 4:
            raise ValueError("Please enter a valid PIN / postal code.")
        return cleaned


class OrderItemOut(BaseModel):
    id: int
    product_id: int | None
    variant_id: int | None
    product_name: str
    product_image: str
    size: str
    color_name: str
    unit_price: float
    quantity: int
    line_total: float

    model_config = {"from_attributes": True}


class OrderOut(BaseModel):
    id: int
    order_number: str
    customer_name: str
    phone: str
    shipping_address: str
    city: str
    state: str
    pin_code: str
    payment_method: str
    status: str
    subtotal: float
    discount_total: float
    shipping_fee: float
    total_amount: float
    created_at: datetime
    items: List[OrderItemOut]

    model_config = {"from_attributes": True}
