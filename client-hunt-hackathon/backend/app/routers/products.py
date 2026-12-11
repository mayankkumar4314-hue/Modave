from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import case, func
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.product import Category, Product
from app.schemas.product import CategoryOut, ProductOut
from app.services.serializers import serialize_product

router = APIRouter(tags=["Products & Categories"])


@router.get("/api/categories", response_model=List[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    categories = db.query(Category).order_by(Category.display_order.asc()).all()
    counts = dict(
        db.query(Product.category_id, func.count(Product.id))
        .group_by(Product.category_id)
        .all()
    )
    result = []
    for c in categories:
        result.append(
            CategoryOut(
                id=c.id,
                name=c.name,
                slug=c.slug,
                description=c.description,
                image_url=c.image_url,
                display_order=c.display_order,
                product_count=counts.get(c.id, 0),
            )
        )
    return result


@router.get("/api/products", response_model=List[ProductOut])
def list_products(
    category: Optional[str] = Query(None, description="Category slug (men, women, kids, accessories)"),
    search: Optional[str] = Query(None, description="Search query for name or description"),
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    sort: Optional[str] = Query("featured", description="featured | price_asc | price_desc | newest"),
    trending: Optional[bool] = Query(None),
    in_stock: Optional[bool] = Query(None),
    tryon_only: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Product)
        .options(joinedload(Product.category), joinedload(Product.variants))
        .join(Category)
    )

    if category and category.lower() != "all":
        query = query.filter(Category.slug == category.lower())

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            (Product.name.ilike(term))
            | (Product.description.ilike(term))
            | (Category.name.ilike(term))
        )

    effective_price_expr = case(
        (
            (Product.discount_price.isnot(None)) & (Product.discount_price < Product.price),
            Product.discount_price,
        ),
        else_=Product.price,
    )

    if min_price is not None:
        query = query.filter(effective_price_expr >= min_price)
    if max_price is not None:
        query = query.filter(effective_price_expr <= max_price)

    if trending is True:
        query = query.filter(Product.is_trending.is_(True))

    if tryon_only is True:
        query = query.filter(Product.tryon_overlay_url.isnot(None))

    if sort == "price_asc":
        query = query.order_by(effective_price_expr.asc())
    elif sort == "price_desc":
        query = query.order_by(effective_price_expr.desc())
    elif sort == "newest":
        query = query.order_by(Product.created_at.desc(), Product.id.desc())
    else:
        query = query.order_by(Product.is_trending.desc(), Product.id.asc())

    products = query.all()
    serialized = [serialize_product(p) for p in products]

    if in_stock is True:
        serialized = [p for p in serialized if p.is_available]

    return serialized


@router.get("/api/products/{product_id}", response_model=ProductOut)
def get_product(product_id: str, db: Session = Depends(get_db)):
    query = db.query(Product).options(
        joinedload(Product.category), joinedload(Product.variants)
    )
    if product_id.isdigit():
        product = query.filter(Product.id == int(product_id)).first()
    else:
        product = query.filter(Product.slug == product_id).first()

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )
    return serialize_product(product)
