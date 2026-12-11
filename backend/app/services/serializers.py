import json
from typing import Dict, List

from app.models.cart import Cart
from app.models.outfit import Outfit
from app.models.product import Product
from app.schemas.cart import CartItemOut, CartOut
from app.schemas.outfit import OutfitItemOut, OutfitOut
from app.schemas.product import ProductColorOption, ProductOut, ProductVariantOut

SIZE_ORDER = ["XS", "S", "M", "L", "XL", "4Y", "6Y", "8Y", "10Y", "One Size"]


def _sort_sizes(sizes: List[str]) -> List[str]:
    rank = {s: i for i, s in enumerate(SIZE_ORDER)}
    return sorted(sizes, key=lambda s: (rank.get(s, 99), s))


def serialize_product(product: Product) -> ProductOut:
    try:
        images = json.loads(product.images_json or "[]")
        if not isinstance(images, list):
            images = []
    except json.JSONDecodeError:
        images = []
    if product.primary_image and product.primary_image not in images:
        images = [product.primary_image] + images

    variants = list(product.variants or [])
    total_stock = sum(max(0, v.stock_quantity) for v in variants)
    in_stock_variants = [v for v in variants if v.stock_quantity > 0]

    seen_sizes = []
    color_map: Dict[str, str] = {}
    for v in (in_stock_variants or variants):
        if v.size not in seen_sizes:
            seen_sizes.append(v.size)
        if v.color_name not in color_map:
            color_map[v.color_name] = v.color_hex

    return ProductOut(
        id=product.id,
        name=product.name,
        slug=product.slug,
        description=product.description,
        category_id=product.category_id,
        category_name=product.category.name if product.category else "Collection",
        category_slug=product.category.slug if product.category else "all",
        price=round(float(product.price), 2),
        discount_price=(
            round(float(product.discount_price), 2)
            if product.discount_price is not None
            else None
        ),
        effective_price=round(product.effective_price, 2),
        primary_image=product.primary_image,
        images=images,
        tryon_overlay_url=product.tryon_overlay_url,
        tryon_slot=product.tryon_slot,
        fabric_care=product.fabric_care,
        is_trending=bool(product.is_trending),
        is_available=bool(product.is_available and total_stock > 0),
        total_stock=total_stock,
        available_sizes=_sort_sizes(seen_sizes),
        available_colors=[
            ProductColorOption(name=name, hex=hx) for name, hx in color_map.items()
        ],
        variants=[ProductVariantOut.model_validate(v) for v in variants],
    )


def serialize_outfit(outfit: Outfit) -> OutfitOut:
    outfit_items = []
    individual_total = 0.0
    common_sizes = None

    for link in sorted(outfit.items, key=lambda i: i.display_order):
        if not link.product:
            continue
        p_out = serialize_product(link.product)
        individual_total += p_out.effective_price
        outfit_items.append(
            OutfitItemOut(
                id=link.id,
                role_label=link.role_label,
                display_order=link.display_order,
                product=p_out,
            )
        )
        garment_sizes = {s for s in p_out.available_sizes if s != "One Size"}
        if garment_sizes:
            common_sizes = (
                garment_sizes if common_sizes is None else common_sizes & garment_sizes
            )

    individual_total = round(individual_total, 2)
    discount_pct = max(0.0, min(50.0, float(outfit.discount_percentage or 0.0)))
    bundle_price = round(individual_total * (1.0 - discount_pct / 100.0), 2)
    savings = round(individual_total - bundle_price, 2)

    sizes_list = _sort_sizes(list(common_sizes)) if common_sizes else ["S", "M", "L"]

    return OutfitOut(
        id=outfit.id,
        name=outfit.name,
        slug=outfit.slug,
        style_tag=outfit.style_tag,
        description=outfit.description,
        image_url=outfit.image_url,
        discount_percentage=discount_pct,
        is_featured=bool(outfit.is_featured),
        individual_total=individual_total,
        bundle_price=bundle_price,
        savings=savings,
        available_sizes=sizes_list,
        items=outfit_items,
    )


def compute_cart_totals(cart: Cart) -> CartOut:
    """Authoritative backend calculation of cart subtotal, bundle savings, shipping, and total."""
    items_out: List[CartItemOut] = []
    subtotal = 0.0
    item_count = 0

    # Track outfit bundle completeness for automatic outfit discount
    outfit_item_groups: Dict[int, set[int]] = {}
    for ci in cart.items:
        if not ci.product or not ci.variant:
            continue
        unit_price = round(ci.product.effective_price, 2)
        orig_price = round(float(ci.product.price), 2)
        line_total = round(unit_price * ci.quantity, 2)
        subtotal += line_total
        item_count += ci.quantity

        if ci.outfit_id and ci.outfit:
            outfit_item_groups.setdefault(ci.outfit_id, set()).add(ci.product_id)

        items_out.append(
            CartItemOut(
                id=ci.id,
                product_id=ci.product_id,
                variant_id=ci.variant_id,
                product_name=ci.product.name,
                product_slug=ci.product.slug,
                product_image=ci.product.primary_image,
                tryon_overlay_url=ci.product.tryon_overlay_url,
                size=ci.variant.size,
                color_name=ci.variant.color_name,
                color_hex=ci.variant.color_hex,
                unit_price=unit_price,
                original_price=orig_price,
                quantity=ci.quantity,
                stock_available=ci.variant.stock_quantity,
                line_total=line_total,
                outfit_id=ci.outfit_id,
                outfit_name=ci.outfit.name if ci.outfit else None,
            )
        )

    # Calculate outfit bundle discount if user has all products of a tagged outfit
    discount_total = 0.0
    seen_outfits = set()
    for ci in cart.items:
        if ci.outfit_id and ci.outfit and ci.outfit_id not in seen_outfits:
            seen_outfits.add(ci.outfit_id)
            required_ids = {oi.product_id for oi in ci.outfit.items}
            present_ids = outfit_item_groups.get(ci.outfit_id, set())
            if required_ids and required_ids.issubset(present_ids):
                outfit_sum = sum(
                    oi.product.effective_price
                    for oi in ci.outfit.items
                    if oi.product
                )
                pct = float(ci.outfit.discount_percentage or 0.0) / 100.0
                discount_total += round(outfit_sum * pct, 2)

    subtotal = round(subtotal, 2)
    discount_total = round(min(discount_total, subtotal), 2)
    net_after_discount = round(subtotal - discount_total, 2)
    # Complimentary express shipping above $150, otherwise $12
    shipping_fee = 0.0 if (net_after_discount == 0 or net_after_discount >= 150.0) else 12.0
    total_amount = round(net_after_discount + shipping_fee, 2)

    return CartOut(
        id=cart.id,
        items=items_out,
        item_count=item_count,
        subtotal=subtotal,
        discount_total=discount_total,
        shipping_fee=shipping_fee,
        total_amount=total_amount,
    )
