"""
End-to-End Customer Journey verification for MODAVÉ FastAPI backend.
Tests all 16 journey steps: register, login, catalog filtering, product details,
outfits, cart, outfit bundle pricing, checkout, order history, profile, wishlist, and logout.
"""

import os
import sys
import uuid
from pathlib import Path

# Use an isolated test database so the live dev DB stays clean
TEST_DB = Path(__file__).resolve().parent / "test_e2e.db"
if TEST_DB.exists():
    TEST_DB.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient
from app.database import engine
from app.main import app


def run_e2e():
    email = f"e2e_{uuid.uuid4().hex[:8]}@modave.com"
    password = "LuxuryUser2026!"

    with TestClient(app) as client:
        # 1. Register
        reg_bad = client.post(
            "/api/auth/register",
            json={
                "full_name": "Aria Vance",
                "email": email,
                "password": "short",
                "confirm_password": "short",
            },
        )
        assert reg_bad.status_code == 422, f"Expected validation error, got {reg_bad.status_code}"

        reg = client.post(
            "/api/auth/register",
            json={
                "full_name": "Aria Vance",
                "email": email,
                "password": password,
                "confirm_password": password,
            },
        )
        assert reg.status_code == 201, reg.text
        token = reg.json()["access_token"]

        # Duplicate email check
        dup = client.post(
            "/api/auth/register",
            json={
                "full_name": "Aria Vance",
                "email": email,
                "password": password,
                "confirm_password": password,
            },
        )
        assert dup.status_code == 409

        # 2. Login
        bad_login = client.post(
            "/api/auth/login", json={"email": email, "password": "WrongPassword1!"}
        )
        assert bad_login.status_code == 401

        login = client.post(
            "/api/auth/login", json={"email": email, "password": password}
        )
        assert login.status_code == 200
        token = login.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 3 & 4. Explore & filter products
        all_prods = client.get("/api/products").json()
        assert len(all_prods) >= 20
        women_prods = client.get("/api/products", params={"category": "women"}).json()
        assert all(p["category_slug"] == "women" for p in women_prods)
        sorted_asc = client.get("/api/products", params={"sort": "price_asc"}).json()
        prices = [p["effective_price"] for p in sorted_asc]
        assert prices == sorted(prices)

        # 5 & 6. Product details + variant selection
        first_prod = client.get(f"/api/products/{women_prods[0]['id']}").json()
        assert len(first_prod["variants"]) > 0
        variant = first_prod["variants"][0]
        initial_stock = variant["stock_quantity"]

        # 7. Virtual Try-On overlay presence
        assert first_prod["tryon_overlay_url"] is not None
        ov_res = client.get(first_prod["tryon_overlay_url"])
        assert ov_res.status_code == 200

        # 8 & 9. Outfits exploration
        outfits = client.get("/api/outfits").json()
        assert len(outfits) >= 6
        outfit_detail = client.get(f"/api/outfits/{outfits[0]['id']}").json()
        assert outfit_detail["bundle_price"] < outfit_detail["individual_total"]

        # 10. Add single item + complete outfit to cart
        add_single = client.post(
            "/api/cart/items",
            json={"product_id": first_prod["id"], "variant_id": variant["id"], "quantity": 1},
            headers=headers,
        )
        assert add_single.status_code == 201, add_single.text

        add_outfit = client.post(
            f"/api/cart/outfits/{outfit_detail['id']}",
            json={},
            headers=headers,
        )
        assert add_outfit.status_code == 201, add_outfit.text
        cart_data = add_outfit.json()
        assert cart_data["discount_total"] > 0, "Outfit bundle discount should be calculated server-side"

        # 11. Update cart quantity + test over-stock guard
        first_item = cart_data["items"][0]
        upd = client.put(
            f"/api/cart/items/{first_item['id']}",
            json={"quantity": 2},
            headers=headers,
        )
        assert upd.status_code == 200

        over_stock = client.put(
            f"/api/cart/items/{first_item['id']}",
            json={"quantity": 999},
            headers=headers,
        )
        assert over_stock.status_code in (400, 422)

        # Wishlist toggle
        w1 = client.post(f"/api/wishlist/{first_prod['id']}", headers=headers)
        assert w1.status_code == 200 and w1.json()["wishlisted"] is True

        # 12, 13, 14. Checkout & order confirmation
        order_res = client.post(
            "/api/orders",
            json={
                "customer_name": "Aria Vance",
                "phone": "+1 555 987 6543",
                "shipping_address": "88 Atelier Boulevard",
                "city": "New York",
                "state": "NY",
                "pin_code": "10013",
            },
            headers=headers,
        )
        assert order_res.status_code == 201, order_res.text
        order = order_res.json()
        assert order["order_number"].startswith("MDV-")
        assert order["payment_method"] == "Cash on Delivery"

        # Verify cart cleared & stock deducted
        cart_after = client.get("/api/cart", headers=headers).json()
        assert cart_after["item_count"] == 0

        prod_after = client.get(f"/api/products/{first_prod['id']}").json()
        v_after = next(v for v in prod_after["variants"] if v["id"] == variant["id"])
        assert v_after["stock_quantity"] < initial_stock

        # 15. View order history & update profile
        history = client.get("/api/orders", headers=headers).json()
        assert len(history) == 1 and history[0]["order_number"] == order["order_number"]

        prof_upd = client.put(
            "/api/profile",
            json={"full_name": "Aria Vance-Laurent", "phone": "+1 555 111 2222"},
            headers=headers,
        )
        assert prof_upd.status_code == 200
        assert prof_upd.json()["full_name"] == "Aria Vance-Laurent"

        # 16. Logout & verify token revocation
        out = client.post("/api/auth/logout", headers=headers)
        assert out.status_code == 200

        me_after_logout = client.get("/api/auth/me", headers=headers)
        assert me_after_logout.status_code == 401

    engine.dispose()
    if TEST_DB.exists():
        TEST_DB.unlink()

    print("ALL 16 E2E CUSTOMER JOURNEY CHECKS PASSED!")


if __name__ == "__main__":
    run_e2e()
