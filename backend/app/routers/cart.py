from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user
from app.database import get_db
from app.models.cart import Cart, CartItem
from app.models.outfit import Outfit, OutfitItem
from app.models.product import Product, ProductVariant
from app.models.user import User
from app.schemas.cart import CartItemAdd, CartItemUpdate, CartOut, OutfitAddToCart
from app.services.serializers import compute_cart_totals

router = APIRouter(prefix="/api/cart", tags=["Shopping Cart"])


def _get_or_create_cart(db: Session, user_id: int) -> Cart:
    cart = (
        db.query(Cart)
        .options(
            joinedload(Cart.items).joinedload(CartItem.product),
            joinedload(Cart.items).joinedload(CartItem.variant),
            joinedload(Cart.items)
            .joinedload(CartItem.outfit)
            .joinedload(Outfit.items)
            .joinedload(OutfitItem.product),
        )
        .filter(Cart.user_id == user_id)
        .first()
    )
    if not cart:
        cart = Cart(user_id=user_id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
    return cart


@router.get("", response_model=CartOut)
def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, current_user.id)
    return compute_cart_totals(cart)


@router.post("/items", response_model=CartOut, status_code=status.HTTP_201_CREATED)
def add_cart_item(
    payload: CartItemAdd,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == payload.product_id).first()
    if not product or not product.is_available:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected product is currently unavailable.",
        )

    variant = (
        db.query(ProductVariant)
        .filter(
            ProductVariant.id == payload.variant_id,
            ProductVariant.product_id == payload.product_id,
        )
        .first()
    )
    if not variant:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please select a valid size and colour for this product.",
        )

    if variant.stock_quantity <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{product.name} ({variant.size}, {variant.color_name}) is out of stock.",
        )

    cart = _get_or_create_cart(db, current_user.id)

    existing_item = (
        db.query(CartItem)
        .filter(
            CartItem.cart_id == cart.id,
            CartItem.product_id == payload.product_id,
            CartItem.variant_id == payload.variant_id,
        )
        .first()
    )

    new_qty = (existing_item.quantity if existing_item else 0) + payload.quantity
    if new_qty > variant.stock_quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {variant.stock_quantity} unit(s) available in stock for {variant.size} / {variant.color_name}.",
        )

    if existing_item:
        existing_item.quantity = new_qty
    else:
        db.add(
            CartItem(
                cart_id=cart.id,
                product_id=payload.product_id,
                variant_id=payload.variant_id,
                quantity=payload.quantity,
            )
        )

    db.commit()
    db.expire_all()
    cart = _get_or_create_cart(db, current_user.id)
    return compute_cart_totals(cart)


@router.post("/outfits/{outfit_id}", response_model=CartOut, status_code=status.HTTP_201_CREATED)
def add_outfit_to_cart(
    outfit_id: int,
    payload: OutfitAddToCart = Body(default_factory=OutfitAddToCart),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    outfit = (
        db.query(Outfit)
        .options(
            joinedload(Outfit.items)
            .joinedload(OutfitItem.product)
            .joinedload(Product.variants)
        )
        .filter(Outfit.id == outfit_id)
        .first()
    )
    if not outfit or not outfit.items:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Curated outfit not found.",
        )

    selection_map = {}
    if payload and payload.selections:
        for sel in payload.selections:
            selection_map[sel.product_id] = sel

    cart = _get_or_create_cart(db, current_user.id)
    preferred_size = payload.preferred_size if payload else None

    for link in outfit.items:
        product = link.product
        if not product or not product.is_available:
            continue
        variants = [v for v in product.variants if v.stock_quantity > 0]
        if not variants:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"'{product.name}' in this outfit is currently out of stock.",
            )

        chosen_variant = None
        sel = selection_map.get(product.id)
        if sel and sel.variant_id:
            chosen_variant = next((v for v in variants if v.id == sel.variant_id), None)
        if not chosen_variant and sel and sel.size:
            chosen_variant = next((v for v in variants if v.size == sel.size), None)
        if not chosen_variant and preferred_size:
            chosen_variant = next((v for v in variants if v.size == preferred_size), None)
        if not chosen_variant:
            chosen_variant = variants[0]

        existing_item = (
            db.query(CartItem)
            .filter(
                CartItem.cart_id == cart.id,
                CartItem.product_id == product.id,
                CartItem.variant_id == chosen_variant.id,
            )
            .first()
        )
        if existing_item:
            if existing_item.quantity + 1 > chosen_variant.stock_quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Insufficient stock for {product.name} ({chosen_variant.size}).",
                )
            existing_item.quantity += 1
            existing_item.outfit_id = outfit.id
        else:
            db.add(
                CartItem(
                    cart_id=cart.id,
                    product_id=product.id,
                    variant_id=chosen_variant.id,
                    quantity=1,
                    outfit_id=outfit.id,
                )
            )

    db.commit()
    db.expire_all()
    cart = _get_or_create_cart(db, current_user.id)
    return compute_cart_totals(cart)


@router.put("/items/{item_id}", response_model=CartOut)
def update_cart_item(
    item_id: int,
    payload: CartItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, current_user.id)
    item = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.cart_id == cart.id)
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cart item not found.",
        )

    variant = db.query(ProductVariant).filter(ProductVariant.id == item.variant_id).first()
    if not variant or payload.quantity > variant.stock_quantity:
        available = variant.stock_quantity if variant else 0
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Requested quantity exceeds available stock ({available} remaining).",
        )

    item.quantity = payload.quantity
    db.commit()
    db.expire_all()
    cart = _get_or_create_cart(db, current_user.id)
    return compute_cart_totals(cart)


@router.delete("/items/{item_id}", response_model=CartOut)
def remove_cart_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, current_user.id)
    item = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.cart_id == cart.id)
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cart item not found.",
        )

    db.delete(item)
    db.commit()
    db.expire_all()
    cart = _get_or_create_cart(db, current_user.id)
    return compute_cart_totals(cart)


@router.delete("", response_model=CartOut)
def clear_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, current_user.id)
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    db.commit()
    db.expire_all()
    cart = _get_or_create_cart(db, current_user.id)
    return compute_cart_totals(cart)
