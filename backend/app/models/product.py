from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(80), nullable=False)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    image_url = Column(String(500), nullable=True)
    display_order = Column(Integer, default=0, nullable=False)

    products = relationship("Product", back_populates="category")


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(180), nullable=False, index=True)
    slug = Column(String(200), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False, index=True)
    price = Column(Float, nullable=False)
    discount_price = Column(Float, nullable=True)
    primary_image = Column(String(500), nullable=False)
    images_json = Column(Text, nullable=False, default="[]")
    tryon_overlay_url = Column(String(500), nullable=True)
    tryon_slot = Column(String(40), nullable=False, default="top")
    fabric_care = Column(String(250), nullable=True)
    is_trending = Column(Boolean, default=False, nullable=False)
    is_available = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    category = relationship("Category", back_populates="products")
    variants = relationship(
        "ProductVariant", back_populates="product", cascade="all, delete-orphan"
    )
    outfit_links = relationship("OutfitItem", back_populates="product")

    @property
    def effective_price(self) -> float:
        if self.discount_price is not None and self.discount_price < self.price:
            return float(self.discount_price)
        return float(self.price)


class ProductVariant(Base):
    __tablename__ = "product_variants"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    size = Column(String(30), nullable=False)
    color_name = Column(String(60), nullable=False)
    color_hex = Column(String(20), nullable=False, default="#252124")
    stock_quantity = Column(Integer, nullable=False, default=10)
    sku = Column(String(80), unique=True, nullable=False)

    product = relationship("Product", back_populates="variants")
