from typing import List, Optional
from pydantic import BaseModel, Field


class CartItemAdd(BaseModel):
    product_id: int
    variant_id: int
    quantity: int = Field(1, ge=1, le=20)


class CartItemUpdate(BaseModel):
    quantity: int = Field(..., ge=1, le=20)


class OutfitCartSelection(BaseModel):
    product_id: int
    variant_id: Optional[int] = None
    size: Optional[str] = None


class OutfitAddToCart(BaseModel):
    selections: Optional[List[OutfitCartSelection]] = None
    preferred_size: Optional[str] = None


class CartItemOut(BaseModel):
    id: int
    product_id: int
    variant_id: int
    product_name: str
    product_slug: str
    product_image: str
    tryon_overlay_url: Optional[str] = None
    size: str
    color_name: str
    color_hex: str
    unit_price: float
    original_price: float
    quantity: int
    stock_available: int
    line_total: float
    outfit_id: Optional[int] = None
    outfit_name: Optional[str] = None


class CartOut(BaseModel):
    id: int
    items: List[CartItemOut]
    item_count: int
    subtotal: float
    discount_total: float
    shipping_fee: float
    total_amount: float
