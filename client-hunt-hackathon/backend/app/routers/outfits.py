from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.outfit import Outfit, OutfitItem
from app.models.product import Product
from app.schemas.outfit import OutfitOut
from app.services.serializers import serialize_outfit

router = APIRouter(prefix="/api/outfits", tags=["Outfits"])


@router.get("", response_model=List[OutfitOut])
def list_outfits(
    style: Optional[str] = Query(None, description="Filter by style tag"),
    featured: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(Outfit).options(
        joinedload(Outfit.items)
        .joinedload(OutfitItem.product)
        .joinedload(Product.variants),
        joinedload(Outfit.items)
        .joinedload(OutfitItem.product)
        .joinedload(Product.category),
    )

    if style and style.lower() != "all":
        query = query.filter(Outfit.style_tag.ilike(f"%{style.strip()}%"))
    if featured is True:
        query = query.filter(Outfit.is_featured.is_(True))

    outfits = query.order_by(Outfit.is_featured.desc(), Outfit.id.asc()).all()
    return [serialize_outfit(o) for o in outfits]


@router.get("/{outfit_id}", response_model=OutfitOut)
def get_outfit(outfit_id: str, db: Session = Depends(get_db)):
    query = db.query(Outfit).options(
        joinedload(Outfit.items)
        .joinedload(OutfitItem.product)
        .joinedload(Product.variants),
        joinedload(Outfit.items)
        .joinedload(OutfitItem.product)
        .joinedload(Product.category),
    )
    if outfit_id.isdigit():
        outfit = query.filter(Outfit.id == int(outfit_id)).first()
    else:
        outfit = query.filter(Outfit.slug == outfit_id).first()

    if not outfit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Curated outfit not found.",
        )
    return serialize_outfit(outfit)
