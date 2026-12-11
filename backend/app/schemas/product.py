from typing import List, Optional
from pydantic import BaseModel


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    display_order: int
    product_count: int = 0

    model_config = {"from_attributes": True}


class ProductVariantOut(BaseModel):
    id: int
    size: str
    color_name: str
    color_hex: str
    stock_quantity: int
    sku: str

    model_config = {"from_attributes": True}


class ProductColorOption(BaseModel):
    name: str
    hex: str


class ProductOut(BaseModel):
    id: int
    name: str
    slug: str
    description: str
    category_id: int
    category_name: str
    category_slug: str
    price: float
    discount_price: Optional[float] = None
    effective_price: float
    primary_image: str
    images: List[str]
    tryon_overlay_url: Optional[str] = None
    tryon_slot: str
    fabric_care: Optional[str] = None
    is_trending: bool
    is_available: bool
    total_stock: int
    available_sizes: List[str]
    available_colors: List[ProductColorOption]
    variants: List[ProductVariantOut]

    model_config = {"from_attributes": True}
