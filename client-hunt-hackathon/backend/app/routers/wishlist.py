from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user
from app.database import get_db
from app.models.product import Product
from app.models.user import User, WishlistItem
from app.schemas.product import ProductOut
from app.services.serializers import serialize_product

router = APIRouter(prefix="/api/wishlist", tags=["Wishlist"])


@router.get("", response_model=List[ProductOut])
def get_wishlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = (
        db.query(WishlistItem)
        .options(
            joinedload(WishlistItem.product).joinedload(Product.category),
            joinedload(WishlistItem.product).joinedload(Product.variants),
        )
        .filter(WishlistItem.user_id == current_user.id)
        .order_by(WishlistItem.created_at.desc())
        .all()
    )
    return [serialize_product(w.product) for w in items if w.product]


@router.post("/{product_id}")
def toggle_wishlist(
    product_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )

    existing = (
        db.query(WishlistItem)
        .filter(
            WishlistItem.user_id == current_user.id,
            WishlistItem.product_id == product_id,
        )
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        return {"wishlisted": False, "product_id": product_id}
    else:
        db.add(WishlistItem(user_id=current_user.id, product_id=product_id))
        db.commit()
        return {"wishlisted": True, "product_id": product_id}
