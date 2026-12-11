# MODAVÉ — AI-Powered Fashion E-Commerce Platform with Virtual Try-On

> **Wear Your Style. Define Your Identity.**

MODAVÉ is a full-stack B2C luxury fashion e-commerce MVP built with **React + Vite + Tailwind CSS** and **Python FastAPI + SQLite (SQLAlchemy ORM)**. It solves two major online fashion shopping challenges:
1. **Virtual Try-On Studio** — Browser camera (`MediaDevices.getUserMedia()`) + HTML5 Canvas garment overlay engine with optional MediaPipe pose-assisted alignment, multi-layer outfit previews, drag/scale/tilt/opacity controls, Studio Photo fallback mode, and local snapshot capture.
2. **Curated Outfit Collections** — Professionally styled multi-piece ensembles referencing real catalogue products, displaying individual vs. combined bundle pricing, one-click complete outfit purchasing, and full-look Virtual Try-On.

---

## Live Demo

[Try MODAVÉ Virtual Try-On](https://modave-1.onrender.com/try-on)

## Demo Screenshots

### Homepage

![MODAVÉ homepage hero](screenshots/homepage-hero.png)

### Shop by Category

![MODAVÉ shop categories](screenshots/shop-categories.png)

### Virtual Try-On Studio

![MODAVÉ virtual try-on studio](screenshots/virtual-try-on-studio.png)

### Layered Outfit Preview

![MODAVÉ layered outfit virtual try-on](screenshots/virtual-try-on-layered.png)

---

## Technology Stack

- **Frontend:** React 18, JavaScript, Vite, Tailwind CSS, React Router v7, Axios, Lucide React, Framer Motion, `@mediapipe/tasks-vision`
- **Backend:** Python FastAPI, Pydantic v2, SQLAlchemy 2.0 ORM, bcrypt password hashing, JWT (`python-jose`), token revocation on logout
- **Database:** SQLite (`modave.db` for MVP; SQLAlchemy models ready for PostgreSQL via `DATABASE_URL`)
- **Local Media Assets:** Served directly from `image/` and `video/fasionwalk.mp4`, alongside non-destructive cropped studio & transparent PNG overlay assets in `backend/static/derived/`.

---

## Project Structure

```text
client-hunt-hackathon/
├── backend/
│   ├── app/
│   │   ├── core/          # Config, JWT & bcrypt security, auth dependencies
│   │   ├── models/        # SQLAlchemy ORM tables (13 tables)
│   │   ├── routers/       # auth, products, outfits, cart, orders, profile, wishlist
│   │   ├── schemas/       # Pydantic validation & response schemas
│   │   ├── services/      # Serializers, price engine, DB seeding
│   │   ├── database.py    # SQLAlchemy engine & session dependency
│   │   └── main.py        # FastAPI app, CORS, static media mounts, startup seed
│   ├── scripts/
│   │   └── prepare_assets.py  # Generates studio crops & transparent try-on PNGs
│   ├── tests/
│   │   └── test_e2e_journey.py
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/    # Navbar, Footer, ProductCard, OutfitCard, ToastBanner, ProtectedRoute
│   │   ├── context/       # AuthContext, CartContext, WishlistContext
│   │   ├── layouts/       # MainLayout
│   │   ├── pages/         # Home, Shop, ProductDetail, Outfits, OutfitDetail, VirtualTryOn, Cart, Checkout, OrderConfirmation, Profile, Login/Register
│   │   └── services/      # Axios API client & formatting helpers
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js     # Proxies /api and /media to FastAPI
├── image/                 # Original provided fashion photography (untouched)
├── video/                 # Original fasionwalk.mp4 hero video (untouched)
├── .gitignore
└── README.md
```

---

## Setup & Installation

### 1. Backend Setup

```powershell
cd backend
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

*(Optional)* Regenerate derived studio & transparent try-on overlay assets from `image/`:
```powershell
python scripts/prepare_assets.py
```

Start the FastAPI backend (automatically creates `modave.db` and seeds 4 categories, 26 products, 8 curated outfits, and a sample customer account):
```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend API documentation is available at `http://127.0.0.1:8000/docs`.

### 2. Frontend Setup

In a second terminal:
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Environment Variables

**Backend (`backend/.env`):**
- `APP_NAME` — API title (`MODAVÉ API`)
- `SECRET_KEY` — Secret signing key for JWT access tokens
- `ALGORITHM` — JWT signing algorithm (`HS256`)
- `ACCESS_TOKEN_EXPIRE_MINUTES` — Token lifetime in minutes (`1440`)
- `DATABASE_URL` — SQLite or PostgreSQL connection string (`sqlite:///./modave.db`)
- `CORS_ORIGINS` — Comma-separated allowed frontend origins

**Frontend (`frontend/.env`):**
- `VITE_API_BASE` — Leave empty when using Vite's `/api` proxy in development, or set to your deployed FastAPI URL in production.

---

## Implemented Features

- **Authentication & Security:** Registration with email/password validation, duplicate email protection, bcrypt hashing, JWT Bearer authentication, protected routes, profile & shipping address management, wishlist persistence, and token-revoking logout.
- **Product Catalogue & Details:** 4 categories (Women, Men, Kids, Accessories), live search, category/price/stock filtering, sorting, size & colour variant matrix with real-time stock checks.
- **Curated Outfits:** 8 multi-piece styled outfits referencing actual catalogue products, showing individual prices vs. automatic bundle discount, individual piece purchasing, and one-click complete outfit add-to-cart.
- **Virtual Try-On Studio:** Live camera preview (`getUserMedia()`), graceful permission/hardware error handling, Studio Photo & custom upload fallback mode, transparent PNG garment overlays, multi-layer outfit try-on, drag/scale/rotate controls, optional MediaPipe pose alignment, and PNG snapshot download.
- **Cart & Checkout:** Server-side price, bundle discount, and shipping calculations, stock-validated quantity updates, Cash on Delivery checkout, atomic stock deduction, generated `MDV-...` order numbers, and order history.

**Sample Customer Account (for quick testing):**
- Email: `atelier@modave.com`
- Password: `Modave2026!`

---

## Known Limitations (MVP)

- **Virtual Try-On Garment Fitting:** Uses 2D transparent PNG overlays with optional browser MediaPipe pose-landmark alignment and manual fit controls rather than photorealistic 3D cloth simulation or server-side generative image synthesis.
- **AI Pose Model Offline Fallback:** MediaPipe PoseLandmarker loads its WASM/model weights from CDN when toggled on; in offline or restricted environments, it gracefully falls back to manual drag and slider controls.
- **Payment Method:** Cash on Delivery (COD) is the active payment method for the MVP; online card/UPI payment gateways are intentionally omitted.
- **Kids Assets:** Because the provided `image/` folder contained adult apparel and flat-lay items only, Kids products share curated studio knitwear/overshirt crops adapted with junior sizing (`4Y`–`10Y`).
