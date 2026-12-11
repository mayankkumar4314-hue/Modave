import json
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.cart import Cart
from app.models.outfit import Outfit, OutfitItem
from app.models.product import Category, Product, ProductVariant
from app.models.user import CustomerAddress, User


def seed_database(db: Session) -> None:
    """Populate initial luxury fashion categories, products, outfits, and a demo user if DB is empty."""
    if db.query(Category).count() > 0:
        return

    categories_data = [
        {
            "name": "Women",
            "slug": "women",
            "description": "Tailored silhouettes, silk blouses, knit cardigans, and editorial denim.",
            "image_url": "/media/images/deb47181913e86c7789abff33d849b5e.jpg",
            "display_order": 1,
        },
        {
            "name": "Men",
            "slug": "men",
            "description": "Structured outerwear, heavyweight fleece, poplin shirting, and wide-cut trousers.",
            "image_url": "/media/derived/grid_navy_crewneck_full_studio.jpg",
            "display_order": 2,
        },
        {
            "name": "Kids",
            "slug": "kids",
            "description": "Soft organic knits, junior atelier overshirts, and comfortable everyday essentials.",
            "image_url": "/media/derived/grid_sand_overshirt_top_studio.jpg",
            "display_order": 3,
        },
        {
            "name": "Accessories",
            "slug": "accessories",
            "description": "Structured baguette bags, artisan totes, pearl jewelry, and silk hair pieces.",
            "image_url": "/media/derived/bow_shoulder_bag_studio.jpg",
            "display_order": 4,
        },
    ]

    cat_map = {}
    for c_data in categories_data:
        cat = Category(**c_data)
        db.add(cat)
        db.flush()
        cat_map[c_data["slug"]] = cat

    def add_product(
        *,
        name: str,
        slug: str,
        description: str,
        category_slug: str,
        price: float,
        discount_price: float | None,
        primary_image: str,
        images: list[str],
        tryon_overlay_url: str | None,
        tryon_slot: str,
        fabric_care: str,
        is_trending: bool,
        sizes: list[str],
        colors: list[tuple[str, str]],
        stock_per_variant: int = 12,
    ) -> Product:
        p = Product(
            name=name,
            slug=slug,
            description=description,
            category_id=cat_map[category_slug].id,
            price=price,
            discount_price=discount_price,
            primary_image=primary_image,
            images_json=json.dumps(images),
            tryon_overlay_url=tryon_overlay_url,
            tryon_slot=tryon_slot,
            fabric_care=fabric_care,
            is_trending=is_trending,
            is_available=True,
        )
        db.add(p)
        db.flush()
        for c_idx, (c_name, c_hex) in enumerate(colors):
            for s_idx, size in enumerate(sizes):
                sku = f"MDV-{p.id:03d}-{c_idx + 1}{s_idx + 1}-{size.replace(' ', '')}"
                db.add(
                    ProductVariant(
                        product_id=p.id,
                        size=size,
                        color_name=c_name,
                        color_hex=c_hex,
                        stock_quantity=stock_per_variant,
                        sku=sku,
                    )
                )
        return p

    # ==================== WOMEN ====================
    p_bow_cardigan = add_product(
        name="Velvet-Bow Cream Knit Cardigan",
        slug="velvet-bow-cream-knit-cardigan",
        description="Hand-finished ivory ribbed knit cardigan adorned with deep burgundy velvet bows and tonal covered buttons. Designed for effortless layering over silk camisoles or structured denim.",
        category_slug="women",
        price=148.00,
        discount_price=124.00,
        primary_image="/media/derived/bow_cardigan_studio.jpg",
        images=[
            "/media/derived/bow_cardigan_studio.jpg",
            "/media/images/84a15f3e93a3bb3eba313c703c1d356b.jpg",
        ],
        tryon_overlay_url="/media/derived/bow_cardigan_overlay.png",
        tryon_slot="top",
        fabric_care="65% Merino Wool, 35% Cashmere Blend • Hand wash cold",
        is_trending=True,
        sizes=["XS", "S", "M", "L"],
        colors=[("Luxury Cream", "#F7EFE7"), ("Rose Quartz", "#E8A6B5")],
    )

    p_breton_sweater = add_product(
        name="Off-Shoulder Breton Knit Pullover",
        slug="off-shoulder-breton-knit-pullover",
        description="Relaxed asymmetric neckline pullover crafted in heavyweight ribbed cotton-silk yarn with classic midnight navy and ivory coastal stripes.",
        category_slug="women",
        price=135.00,
        discount_price=112.00,
        primary_image="/media/derived/breton_sweater_studio.jpg",
        images=[
            "/media/derived/breton_sweater_studio.jpg",
            "/media/images/download (2).png",
        ],
        tryon_overlay_url="/media/derived/breton_sweater_overlay.png",
        tryon_slot="top",
        fabric_care="80% Organic Combed Cotton, 20% Silk • Dry flat",
        is_trending=True,
        sizes=["XS", "S", "M", "L", "XL"],
        colors=[("Midnight & Cream", "#1E2740"), ("Ivory Noir", "#252124")],
    )

    p_burgundy_blouse = add_product(
        name="Burgundy Silk Draped Atelier Blouse",
        slug="burgundy-silk-draped-atelier-blouse",
        description="Fluid mulberry-silk button-down blouse in rich Bordeaux wine with relaxed cuffed sleeves and tailored French seams. Transitions seamlessly from boardroom to evening dining.",
        category_slug="women",
        price=175.00,
        discount_price=None,
        primary_image="/media/images/deb47181913e86c7789abff33d849b5e.jpg",
        images=[
            "/media/images/deb47181913e86c7789abff33d849b5e.jpg",
            "/media/derived/grid_burgundy_wrap_top_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_burgundy_wrap_top_overlay.png",
        tryon_slot="top",
        fabric_care="100% Mulberry Silk • Dry clean recommended",
        is_trending=True,
        sizes=["XS", "S", "M", "L"],
        colors=[("Bordeaux Wine", "#5C1B28"), ("Deep Rose", "#B76E79")],
    )

    p_noir_palazzo = add_product(
        name="Noir High-Waisted Pleated Trousers",
        slug="noir-high-waisted-pleated-trousers",
        description="Architectural double-pleated wide-leg trousers tailored from draped Italian suiting wool-crepe for an elongated, sculpted silhouette.",
        category_slug="women",
        price=165.00,
        discount_price=142.00,
        primary_image="/media/derived/grid_onyx_zip_hoodie_bottom_studio.jpg",
        images=[
            "/media/images/deb47181913e86c7789abff33d849b5e.jpg",
            "/media/derived/grid_onyx_zip_hoodie_bottom_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_onyx_zip_hoodie_bottom_overlay.png",
        tryon_slot="bottom",
        fabric_care="72% Virgin Wool, 28% Viscose • Press low heat",
        is_trending=False,
        sizes=["XS", "S", "M", "L", "XL"],
        colors=[("Atelier Noir", "#252124")],
    )

    p_ivory_poplin = add_product(
        name="Ivory Tailored Poplin Shirt",
        slug="ivory-tailored-poplin-shirt",
        description="Crisp high-thread-count Egyptian cotton poplin shirt with mother-of-pearl buttons and a softly curved French hem.",
        category_slug="women",
        price=128.00,
        discount_price=None,
        primary_image="/media/derived/grid_white_poplin_brown_top_studio.jpg",
        images=[
            "/media/images/ac30d75310b6cd28927b140dc882b00e.jpg",
            "/media/derived/grid_white_poplin_brown_top_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_white_poplin_brown_top_overlay.png",
        tryon_slot="top",
        fabric_care="100% Egyptian Cotton Poplin • Machine wash cold",
        is_trending=False,
        sizes=["XS", "S", "M", "L"],
        colors=[("Crisp Ivory", "#FFFDF9")],
    )

    p_taupe_trousers = add_product(
        name="Espresso & Taupe Pleated Wide Trousers",
        slug="espresso-taupe-pleated-wide-trousers",
        description="High-waisted wide-leg tailored trousers in warm espresso-taupe gabardine with deep front pleats and fluid movement.",
        category_slug="women",
        price=158.00,
        discount_price=134.00,
        primary_image="/media/derived/grid_white_poplin_brown_bottom_studio.jpg",
        images=[
            "/media/images/ac30d75310b6cd28927b140dc882b00e.jpg",
            "/media/derived/grid_white_poplin_brown_bottom_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_white_poplin_brown_bottom_overlay.png",
        tryon_slot="bottom",
        fabric_care="68% Tencel Lyocell, 32% Linen • Dry clean",
        is_trending=False,
        sizes=["XS", "S", "M", "L"],
        colors=[("Warm Espresso", "#4B3832"), ("Sand Taupe", "#A89382")],
    )

    p_moto_jacket = add_product(
        name="Noir Cropped Leather Moto Jacket",
        slug="noir-cropped-leather-moto-jacket",
        description="Supple cropped biker jacket with asymmetrical silver hardware, notched lapels, and belted waist detail for elevated evening edge.",
        category_slug="women",
        price=285.00,
        discount_price=240.00,
        primary_image="/media/derived/grid_black_leather_crop_top_studio.jpg",
        images=[
            "/media/images/58f923e31ce3ecad2d6d544a7244331f.jpg",
            "/media/derived/grid_black_leather_crop_top_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_black_leather_crop_top_overlay.png",
        tryon_slot="outerwear",
        fabric_care="100% Full-Grain Lambskin • Specialist leather care",
        is_trending=True,
        sizes=["XS", "S", "M", "L"],
        colors=[("Obsidian Black", "#1D1B1C")],
    )

    p_sky_oxford = add_product(
        name="Powder-Blue Relaxed Oxford Shirt",
        slug="powder-blue-relaxed-oxford-shirt",
        description="Breezy menswear-inspired organic cotton oxford shirt in soft sky blue, tailored for effortless open-front layering.",
        category_slug="women",
        price=118.00,
        discount_price=96.00,
        primary_image="/media/images/9e990f6d93d03bb6e1c729bfc079e71a.jpg",
        images=[
            "/media/images/9e990f6d93d03bb6e1c729bfc079e71a.jpg",
            "/media/derived/coastal_wide_jeans_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/breton_sweater_overlay.png",
        tryon_slot="top",
        fabric_care="100% Organic Oxford Cotton • Gentle wash",
        is_trending=False,
        sizes=["XS", "S", "M", "L", "XL"],
        colors=[("Powder Sky", "#9ABCE0"), ("White", "#FFFFFF")],
    )

    p_coquette_denim = add_product(
        name="High-Rise Vintage Wide-Leg Denim",
        slug="high-rise-vintage-wide-leg-denim",
        description="Sculpted high-rise wide-leg denim washed for a sun-faded indigo patina with subtle tonal jacquard texture.",
        category_slug="women",
        price=142.00,
        discount_price=None,
        primary_image="/media/derived/coquette_denim_studio.jpg",
        images=[
            "/media/derived/coquette_denim_studio.jpg",
            "/media/derived/coastal_wide_jeans_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/coquette_denim_overlay.png",
        tryon_slot="bottom",
        fabric_care="100% Regenerative Cotton Denim • Wash inside out",
        is_trending=True,
        sizes=["XS", "S", "M", "L"],
        colors=[("Vintage Indigo", "#627A9C")],
    )

    p_noir_tank = add_product(
        name="Sculpted Noir Ribbed Evening Tank",
        slug="sculpted-noir-ribbed-evening-tank",
        description="Minimalist scoop-neck tank knitted in second-skin stretch modal rib—ideal under blazers or styled solo after dusk.",
        category_slug="women",
        price=68.00,
        discount_price=54.00,
        primary_image="/media/images/d349e6f03ab521b834f8bbd894caab70.jpg",
        images=[
            "/media/images/d349e6f03ab521b834f8bbd894caab70.jpg",
            "/media/derived/grid_black_leather_crop_top_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_black_leather_crop_top_overlay.png",
        tryon_slot="top",
        fabric_care="92% Tencel Modal, 8% Elastane • Machine wash cold",
        is_trending=False,
        sizes=["XS", "S", "M", "L"],
        colors=[("Midnight Noir", "#1F1D1E")],
    )

    # ==================== MEN ====================
    p_navy_crewneck = add_product(
        name="Midnight Relaxed Atelier Crewneck",
        slug="midnight-relaxed-atelier-crewneck",
        description="Boxy-fit French terry crewneck sweatshirt in deep midnight navy with dropped shoulders and structured rib cuffs.",
        category_slug="men",
        price=125.00,
        discount_price=105.00,
        primary_image="/media/derived/grid_navy_crewneck_top_studio.jpg",
        images=[
            "/media/derived/grid_navy_crewneck_top_studio.jpg",
            "/media/derived/grid_navy_crewneck_full_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_navy_crewneck_top_overlay.png",
        tryon_slot="top",
        fabric_care="480gsm 100% Organic French Terry Cotton",
        is_trending=True,
        sizes=["S", "M", "L", "XL"],
        colors=[("Midnight Navy", "#1C243B"), ("Charcoal", "#37373B")],
    )

    p_charcoal_denim = add_product(
        name="Washed Charcoal Baggy Street Denim",
        slug="washed-charcoal-baggy-street-denim",
        description="Heavyweight 14oz relaxed wide-leg denim treated with an artisan charcoal enzyme wash for subtle depth.",
        category_slug="men",
        price=145.00,
        discount_price=None,
        primary_image="/media/derived/grid_navy_crewneck_bottom_studio.jpg",
        images=[
            "/media/derived/grid_navy_crewneck_bottom_studio.jpg",
            "/media/derived/grid_moto_leather_white_bottom_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_navy_crewneck_bottom_overlay.png",
        tryon_slot="bottom",
        fabric_care="100% Japanese Cotton Denim • Cold wash",
        is_trending=False,
        sizes=["S", "M", "L", "XL"],
        colors=[("Washed Charcoal", "#333438")],
    )

    p_moto_blouson = add_product(
        name="Urban Black Leather Blouson Jacket",
        slug="urban-black-leather-blouson-jacket",
        description="Clean-lined zip-front blouson jacket crafted in matte pebble leather over a crisp relaxed fit.",
        category_slug="men",
        price=310.00,
        discount_price=265.00,
        primary_image="/media/derived/grid_moto_leather_white_top_studio.jpg",
        images=[
            "/media/derived/grid_moto_leather_white_top_studio.jpg",
            "/media/derived/grid_moto_leather_white_full_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_moto_leather_white_top_overlay.png",
        tryon_slot="outerwear",
        fabric_care="100% Calfskin Leather • Viscose satin lining",
        is_trending=True,
        sizes=["S", "M", "L", "XL"],
        colors=[("Onyx Black", "#1C1B1D")],
    )

    p_ny_sweatshirt = add_product(
        name="NYC Heritage Washed Fleece Pullover",
        slug="nyc-heritage-washed-fleece-pullover",
        description="Garment-dyed charcoal fleece sweatshirt featuring collegiate New York crest embroidery and vintage ribbed trim.",
        category_slug="men",
        price=115.00,
        discount_price=94.00,
        primary_image="/media/derived/grid_ny_sweatshirt_top_studio.jpg",
        images=[
            "/media/derived/grid_ny_sweatshirt_top_studio.jpg",
            "/media/derived/grid_ny_sweatshirt_full_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_ny_sweatshirt_top_overlay.png",
        tryon_slot="top",
        fabric_care="100% Combed Fleece Cotton • Gentle wash",
        is_trending=False,
        sizes=["S", "M", "L", "XL"],
        colors=[("Washed Graphite", "#45464A")],
    )

    p_sand_overshirt = add_product(
        name="Sand Corduroy Atelier Overshirt",
        slug="sand-corduroy-atelier-overshirt",
        description="Warm sand-beige micro-corduroy overshirt styled over a fine Breton striped knit tee—built for transitional layering.",
        category_slug="men",
        price=154.00,
        discount_price=129.00,
        primary_image="/media/derived/grid_sand_overshirt_top_studio.jpg",
        images=[
            "/media/derived/grid_sand_overshirt_top_studio.jpg",
            "/media/derived/grid_sand_overshirt_full_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_sand_overshirt_top_overlay.png",
        tryon_slot="outerwear",
        fabric_care="100% Fine-Wale Cotton Corduroy • Cold wash",
        is_trending=False,
        sizes=["S", "M", "L", "XL"],
        colors=[("Warm Sand", "#D6C7B5")],
    )

    p_cargo_hoodie = add_product(
        name="Acid-Wash Heavyweight Cargo Hoodie",
        slug="acid-wash-heavyweight-cargo-hoodie",
        description="Architectural double-hooded pullover paired with utilitarian pleated pocket styling in mineral acid-wash charcoal.",
        category_slug="men",
        price=138.00,
        discount_price=None,
        primary_image="/media/derived/grid_cargo_hoodie_top_studio.jpg",
        images=[
            "/media/derived/grid_cargo_hoodie_top_studio.jpg",
            "/media/derived/grid_cargo_hoodie_full_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_cargo_hoodie_top_overlay.png",
        tryon_slot="top",
        fabric_care="500gsm Heavy Loopback Cotton",
        is_trending=False,
        sizes=["S", "M", "L", "XL"],
        colors=[("Mineral Charcoal", "#2D2E32")],
    )

    p_cargo_pants = add_product(
        name="Obsidian Multi-Pocket Cargo Trousers",
        slug="obsidian-multi-pocket-cargo-trousers",
        description="Wide-cut utility cargo trousers with articulated knees and tonal bellows pockets.",
        category_slug="men",
        price=152.00,
        discount_price=130.00,
        primary_image="/media/derived/grid_cargo_hoodie_bottom_studio.jpg",
        images=[
            "/media/derived/grid_cargo_hoodie_bottom_studio.jpg",
            "/media/derived/grid_cargo_hoodie_full_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_cargo_hoodie_bottom_overlay.png",
        tryon_slot="bottom",
        fabric_care="100% Ripstop Cotton Twill • Cold wash",
        is_trending=False,
        sizes=["S", "M", "L", "XL"],
        colors=[("Obsidian", "#232325")],
    )

    p_jersey_79 = add_product(
        name="LA 79 Mesh Streetwear Jersey",
        slug="la-79-mesh-streetwear-jersey",
        description="Oversized athletic mesh tee with heritage varsity numeral 79 applique and striped V-neck collar.",
        category_slug="men",
        price=88.00,
        discount_price=72.00,
        primary_image="/media/derived/grid_jersey_79_top_studio.jpg",
        images=[
            "/media/derived/grid_jersey_79_top_studio.jpg",
            "/media/images/3cc7a88f69fcb03b1119783dfe701b0b.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_jersey_79_top_overlay.png",
        tryon_slot="top",
        fabric_care="Breathable Technical Mesh • Machine wash cold",
        is_trending=False,
        sizes=["S", "M", "L", "XL"],
        colors=[("Pitch Black", "#1C1C1E"), ("Chalk White", "#F5F2EE")],
    )

    # ==================== KIDS ====================
    p_kids_bow_cardigan = add_product(
        name="Junior Velvet-Bow Knit Cardigan",
        slug="junior-velvet-bow-knit-cardigan",
        description="Ultra-soft cotton-cashmere kids cardigan finished with signature MODAVÉ embroidered bows and rounded comfort buttons.",
        category_slug="kids",
        price=78.00,
        discount_price=64.00,
        primary_image="/media/derived/bow_cardigan_studio.jpg",
        images=["/media/derived/bow_cardigan_studio.jpg"],
        tryon_overlay_url="/media/derived/bow_cardigan_overlay.png",
        tryon_slot="top",
        fabric_care="100% Soft Organic Cotton Knit • Hypoallergenic",
        is_trending=False,
        sizes=["4Y", "6Y", "8Y", "10Y"],
        colors=[("Soft Cream", "#F7EFE7"), ("Blush Rose", "#E8A6B5")],
    )

    p_kids_breton = add_product(
        name="Junior Coastal Breton Knit Pullover",
        slug="junior-coastal-breton-knit-pullover",
        description="Cozy midweight striped knit sweater built for all-day play and family weekend outings.",
        category_slug="kids",
        price=68.00,
        discount_price=None,
        primary_image="/media/derived/breton_sweater_studio.jpg",
        images=["/media/derived/breton_sweater_studio.jpg"],
        tryon_overlay_url="/media/derived/breton_sweater_overlay.png",
        tryon_slot="top",
        fabric_care="100% Organic Cotton • Machine washable",
        is_trending=False,
        sizes=["4Y", "6Y", "8Y", "10Y"],
        colors=[("Navy & Cream", "#1E2740")],
    )

    p_kids_zip_hoodie = add_product(
        name="Junior Heather Cloud Zip Hoodie",
        slug="junior-heather-cloud-zip-hoodie",
        description="Plush brushed fleece zip-up hoodie in cool cloud grey with double-lined hood and smooth brass zipper.",
        category_slug="kids",
        price=64.00,
        discount_price=52.00,
        primary_image="/media/derived/grid_heather_zip_hoodie_top_studio.jpg",
        images=[
            "/media/derived/grid_heather_zip_hoodie_top_studio.jpg",
            "/media/derived/grid_heather_zip_hoodie_full_studio.jpg",
        ],
        tryon_overlay_url="/media/derived/grid_heather_zip_hoodie_top_overlay.png",
        tryon_slot="outerwear",
        fabric_care="85% Organic Cotton, 15% Recycled Poly Fleece",
        is_trending=False,
        sizes=["4Y", "6Y", "8Y", "10Y"],
        colors=[("Heather Cloud", "#D6D7DB")],
    )

    p_kids_overshirt = add_product(
        name="Junior Sand Atelier Overshirt Set",
        slug="junior-sand-atelier-overshirt-set",
        description="Relaxed junior corduroy overshirt layered with a soft striped tee for effortless smart-casual family occasions.",
        category_slug="kids",
        price=84.00,
        discount_price=70.00,
        primary_image="/media/derived/grid_sand_overshirt_top_studio.jpg",
        images=["/media/derived/grid_sand_overshirt_top_studio.jpg"],
        tryon_overlay_url="/media/derived/grid_sand_overshirt_top_overlay.png",
        tryon_slot="outerwear",
        fabric_care="100% Soft-Brushed Cotton • Gentle cycle",
        is_trending=False,
        sizes=["4Y", "6Y", "8Y", "10Y"],
        colors=[("Sand Beige", "#D6C7B5")],
    )

    # ==================== ACCESSORIES ====================
    p_bow_bag = add_product(
        name="Ivory Bow-Clasp Baguette Shoulder Bag",
        slug="ivory-bow-clasp-baguette-shoulder-bag",
        description="Structured pebble-finish vegan leather baguette bag crowned with a sculptural champagne-gold bow clasp.",
        category_slug="accessories",
        price=132.00,
        discount_price=108.00,
        primary_image="/media/derived/bow_shoulder_bag_studio.jpg",
        images=[
            "/media/derived/bow_shoulder_bag_studio.jpg",
            "/media/images/84a15f3e93a3bb3eba313c703c1d356b.jpg",
        ],
        tryon_overlay_url="/media/derived/bow_shoulder_bag_overlay.png",
        tryon_slot="accessory_bag",
        fabric_care="Structured Eco-Leather • Dust bag included",
        is_trending=True,
        sizes=["One Size"],
        colors=[("Porcelain Cream", "#F6F1EA")],
    )

    p_la_tote = add_product(
        name="Los Angeles Navy Atelier Canvas Tote",
        slug="los-angeles-navy-atelier-canvas-tote",
        description="Generously proportioned heavy-duck canvas shoulder tote in deep midnight navy with crisp embroidered lettering.",
        category_slug="accessories",
        price=62.00,
        discount_price=49.00,
        primary_image="/media/derived/la_navy_tote_studio.jpg",
        images=[
            "/media/derived/la_navy_tote_studio.jpg",
            "/media/images/download (2).png",
        ],
        tryon_overlay_url="/media/derived/la_navy_tote_overlay.png",
        tryon_slot="accessory_bag",
        fabric_care="16oz Organic Cotton Canvas • Spot clean",
        is_trending=False,
        sizes=["One Size"],
        colors=[("Midnight Navy", "#1D263E")],
    )

    p_pearl_earrings = add_product(
        name="Pearl & Champagne Bow Drop Earrings",
        slug="pearl-champagne-bow-drop-earrings",
        description="Delicate 18k gold-vermeil bow studs suspended above luminous freshwater baroque pearls.",
        category_slug="accessories",
        price=58.00,
        discount_price=None,
        primary_image="/media/derived/pearl_bow_earrings_studio.jpg",
        images=["/media/derived/pearl_bow_earrings_studio.jpg"],
        tryon_overlay_url="/media/derived/pearl_bow_earrings_overlay.png",
        tryon_slot="accessory_jewelry",
        fabric_care="18k Gold Vermeil & Freshwater Pearl",
        is_trending=False,
        sizes=["One Size"],
        colors=[("Champagne Gold", "#D4B475")],
    )

    p_scrunchie = add_product(
        name="Bordeaux Silk Velvet Scrunchie",
        slug="bordeaux-silk-velvet-scrunchie",
        description="Generously pleated silk-velvet hair scrunchie crafted to protect delicate hair strands without creasing.",
        category_slug="accessories",
        price=24.00,
        discount_price=18.00,
        primary_image="/media/derived/burgundy_scrunchie_studio.jpg",
        images=["/media/derived/burgundy_scrunchie_studio.jpg"],
        tryon_overlay_url="/media/derived/burgundy_scrunchie_overlay.png",
        tryon_slot="accessory_jewelry",
        fabric_care="100% Mulberry Silk Velvet",
        is_trending=False,
        sizes=["One Size"],
        colors=[("Bordeaux", "#5C1B28"), ("Deep Rose", "#B76E79")],
    )

    # ==================== CURATED OUTFITS ====================
    outfits_spec = [
        {
            "name": "Coquette Velvet-Bow Chic",
            "slug": "coquette-velvet-bow-chic",
            "style_tag": "Casual Everyday",
            "description": "Our signature MODAVÉ ensemble pairing the Velvet-Bow Cream Cardigan with vintage high-rise wide denim, the Ivory Bow-Clasp Baguette, pearl bow drops, and a silk Bordeaux scrunchie.",
            "image_url": "/media/images/84a15f3e93a3bb3eba313c703c1d356b.jpg",
            "discount_percentage": 15.0,
            "is_featured": True,
            "items": [
                (p_bow_cardigan, "Top Layer"),
                (p_coquette_denim, "Bottoms"),
                (p_bow_bag, "Handbag"),
                (p_pearl_earrings, "Jewelry"),
                (p_scrunchie, "Hair Accent"),
            ],
        },
        {
            "name": "Bordeaux Atelier Office Edit",
            "slug": "bordeaux-atelier-office-edit",
            "style_tag": "Office Wear",
            "description": "Effortless boardroom poise combining our fluid Burgundy Silk Draped Blouse with architectural Noir Pleated Palazzo Trousers.",
            "image_url": "/media/images/deb47181913e86c7789abff33d849b5e.jpg",
            "discount_percentage": 12.0,
            "is_featured": True,
            "items": [
                (p_burgundy_blouse, "Silk Blouse"),
                (p_noir_palazzo, "Tailored Trousers"),
                (p_pearl_earrings, "Jewelry"),
            ],
        },
        {
            "name": "Parisian Smart Casual Look",
            "slug": "parisian-smart-casual-look",
            "style_tag": "Smart Casual",
            "description": "Sunlit Parisian street tailoring pairing the crisp Ivory Poplin Shirt with Espresso Pleated Wide Trousers and our Pearl Bow Drop Earrings.",
            "image_url": "/media/images/ac30d75310b6cd28927b140dc882b00e.jpg",
            "discount_percentage": 12.0,
            "is_featured": True,
            "items": [
                (p_ivory_poplin, "Poplin Shirt"),
                (p_taupe_trousers, "Wide Trousers"),
                (p_bow_bag, "Shoulder Bag"),
            ],
        },
        {
            "name": "Coastal Breton Weekend",
            "slug": "coastal-breton-weekend",
            "style_tag": "Casual Everyday",
            "description": "Relaxed maritime knitwear featuring the Off-Shoulder Breton Sweater, High-Rise Vintage Wide Denim, and the Los Angeles Navy Canvas Tote.",
            "image_url": "/media/images/download (2).png",
            "discount_percentage": 14.0,
            "is_featured": True,
            "items": [
                (p_breton_sweater, "Knitwear"),
                (p_coquette_denim, "Wide Denim"),
                (p_la_tote, "Canvas Tote"),
            ],
        },
        {
            "name": "After-Hours Moto Edge",
            "slug": "after-hours-moto-edge",
            "style_tag": "Party Wear",
            "description": "Statement nocturnal silhouette layering the Noir Cropped Leather Moto Jacket over our Sculpted Ribbed Tank and Washed Charcoal Baggy Denim.",
            "image_url": "/media/images/58f923e31ce3ecad2d6d544a7244331f.jpg",
            "discount_percentage": 12.0,
            "is_featured": True,
            "items": [
                (p_moto_jacket, "Leather Jacket"),
                (p_noir_tank, "Base Layer"),
                (p_charcoal_denim, "Charcoal Denim"),
            ],
        },
        {
            "name": "Downtown Midnight Streetwear",
            "slug": "downtown-midnight-streetwear",
            "style_tag": "Streetwear",
            "description": "Elevated monochrome streetwear uniting the Midnight Relaxed Atelier Crewneck with Washed Charcoal Baggy Denim and Urban Blouson layering.",
            "image_url": "/media/derived/grid_navy_crewneck_full_studio.jpg",
            "discount_percentage": 10.0,
            "is_featured": False,
            "items": [
                (p_navy_crewneck, "Crewneck"),
                (p_charcoal_denim, "Denim"),
                (p_la_tote, "Carryall"),
            ],
        },
        {
            "name": "Alpine Winter Layering",
            "slug": "alpine-winter-layering",
            "style_tag": "Winter Collection",
            "description": "Cold-weather luxury combining the Urban Black Leather Blouson, Sand Corduroy Atelier Overshirt, and Obsidian Cargo Trousers.",
            "image_url": "/media/derived/grid_moto_leather_white_full_studio.jpg",
            "discount_percentage": 15.0,
            "is_featured": False,
            "items": [
                (p_moto_blouson, "Leather Outerwear"),
                (p_sand_overshirt, "Mid Layer"),
                (p_cargo_pants, "Cargo Trousers"),
            ],
        },
        {
            "name": "West Coast Gallery Street",
            "slug": "west-coast-gallery-street",
            "style_tag": "Streetwear",
            "description": "Effortless off-duty uniform built around the LA 79 Mesh Jersey, Powder-Blue Oxford layering, and Vintage Wide-Leg Denim.",
            "image_url": "/media/images/3cc7a88f69fcb03b1119783dfe701b0b.jpg",
            "discount_percentage": 10.0,
            "is_featured": False,
            "items": [
                (p_jersey_79, "Graphic Top"),
                (p_coquette_denim, "Relaxed Denim"),
                (p_la_tote, "Tote Bag"),
            ],
        },
    ]

    for o_spec in outfits_spec:
        outfit = Outfit(
            name=o_spec["name"],
            slug=o_spec["slug"],
            style_tag=o_spec["style_tag"],
            description=o_spec["description"],
            image_url=o_spec["image_url"],
            discount_percentage=o_spec["discount_percentage"],
            is_featured=o_spec["is_featured"],
        )
        db.add(outfit)
        db.flush()
        for idx, (prod, role) in enumerate(o_spec["items"]):
            db.add(
                OutfitItem(
                    outfit_id=outfit.id,
                    product_id=prod.id,
                    role_label=role,
                    display_order=idx + 1,
                )
            )

    # Seed one sample customer for quick testing (optional login; registration also works)
    demo_user = User(
        full_name="Camille Laurent",
        email="atelier@modave.com",
        hashed_password=hash_password("Modave2026!"),
        phone="+1 555 014 8820",
    )
    db.add(demo_user)
    db.flush()
    db.add(Cart(user_id=demo_user.id))
    db.add(
        CustomerAddress(
            user_id=demo_user.id,
            full_name="Camille Laurent",
            phone="+1 555 014 8820",
            address_line="412 Rosemont Avenue, Suite 4B",
            city="New York",
            state="NY",
            pin_code="10012",
            is_default=True,
        )
    )

    db.commit()
