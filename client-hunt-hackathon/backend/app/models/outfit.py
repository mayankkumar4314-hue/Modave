from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Outfit(Base):
    __tablename__ = "outfits"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(180), nullable=False)
    slug = Column(String(200), unique=True, index=True, nullable=False)
    style_tag = Column(String(80), nullable=False, index=True)
    description = Column(Text, nullable=False)
    image_url = Column(String(500), nullable=False)
    discount_percentage = Column(Float, nullable=False, default=10.0)
    is_featured = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    items = relationship(
        "OutfitItem",
        back_populates="outfit",
        order_by="OutfitItem.display_order",
        cascade="all, delete-orphan",
    )


class OutfitItem(Base):
    __tablename__ = "outfit_items"

    id = Column(Integer, primary_key=True, index=True)
    outfit_id = Column(Integer, ForeignKey("outfits.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    role_label = Column(String(60), nullable=False, default="Piece")
    display_order = Column(Integer, nullable=False, default=0)

    outfit = relationship("Outfit", back_populates="items")
    product = relationship("Product", back_populates="outfit_links")
