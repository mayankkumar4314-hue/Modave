import secrets
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user
from app.database import get_db
from app.models.cart import Cart, CartItem
from app.models.order import Order, OrderItem
from app.models.outfit import Outfit, OutfitItem
from app.models.user import CustomerAddress, User
from app.schemas.order import OrderCreate, OrderOut
from app.services.serializers import compute_cart_totals

router = APIRouter(prefix="/api/orders", tags=["Orders"])


def _generate_order_number() -> str:
    date_part = datetime.now(timezone.utc).strftime("%Y%m%d")
    rand_part = secrets.token_hex(3).upper()
    return f"MDV-{date_part}-{rand_part}"


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def place_order(
    payload: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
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
        .filter(Cart.user_id == current_user.id)
        .first()
    )
    if not cart or not cart.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your shopping bag is empty. Add items before placing an order.",
        )

    # Validate stock availability for every item
    for ci in cart.items:
        if not ci.product or not ci.product.is_available:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more items in your bag are no longer available.",
            )
        if not ci.variant or ci.variant.stock_quantity < ci.quantity:
            avail = ci.variant.stock_quantity if ci.variant else 0
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient stock for {ci.product.name} ({ci.variant.size if ci.variant else ''}). Only {avail} left.",
            )

    # Authoritative server-side totals calculation
    cart_summary = compute_cart_totals(cart)

    order = Order(
        order_number=_generate_order_number(),
        user_id=current_user.id,
        customer_name=payload.customer_name,
        phone=payload.phone,
        shipping_address=payload.shipping_address,
        city=payload.city,
        state=payload.state,
        pin_code=payload.pin_code,
        payment_method="Cash on Delivery",
        status="Confirmed",
        subtotal=cart_summary.subtotal,
        discount_total=cart_summary.discount_total,
        shipping_fee=cart_summary.shipping_fee,
        total_amount=cart_summary.total_amount,
    )
    db.add(order)
    db.flush()

    for ci in cart.items:
        unit_price = round(ci.product.effective_price, 2)
        line_total = round(unit_price * ci.quantity, 2)
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=ci.product_id,
                variant_id=ci.variant_id,
                product_name=ci.product.name,
                product_image=ci.product.primary_image,
                size=ci.variant.size,
                color_name=ci.variant.color_name,
                unit_price=unit_price,
                quantity=ci.quantity,
                line_total=line_total,
            )
        )
        # Deduct stock atomically
        ci.variant.stock_quantity -= ci.quantity

    # Clear cart items
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()

    # Save shipping address if customer has no saved default address yet
    existing_addr = (
        db.query(CustomerAddress)
        .filter(CustomerAddress.user_id == current_user.id)
        .first()
    )
    if not existing_addr:
        db.add(
            CustomerAddress(
                user_id=current_user.id,
                full_name=payload.customer_name,
                phone=payload.phone,
                address_line=payload.shipping_address,
                city=payload.city,
                state=payload.state,
                pin_code=payload.pin_code,
                is_default=True,
            )
        )

    db.commit()
    order = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.id == order.id)
        .first()
    )
    return OrderOut.model_validate(order)


@router.get("", response_model=List[OrderOut])
def list_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    orders = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return [OrderOut.model_validate(o) for o in orders]


@router.get("/{order_id}", response_model=OrderOut)
def get_order(
    order_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Order).options(joinedload(Order.items)).filter(Order.user_id == current_user.id)
    if order_id.isdigit():
        order = query.filter(Order.id == int(order_id)).first()
    else:
        order = query.filter(Order.order_number == order_id).first()

    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found.",
        )
    return OrderOut.model_validate(order)
