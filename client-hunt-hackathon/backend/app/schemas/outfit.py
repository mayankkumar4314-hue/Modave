from typing import List, Optional
from pydantic import BaseModel
from app.schemas.product import ProductOut


class OutfitItemOut(BaseModel):
    id: int
    role_label: str
    display_order: int
    product: ProductOut


class OutfitOut(BaseModel):
    id: int
    name: str
    slug: str
    style_tag: str
    description: str
    image_url: str
    discount_percentage: float
    is_featured: bool
    individual_total: float
    bundle_price: float
    savings: float
    available_sizes: List[str]
    items: List[OutfitItemOut]

    model_config = {"from_attributes": True}
