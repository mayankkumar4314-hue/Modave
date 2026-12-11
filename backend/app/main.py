from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import auth, cart, orders, outfits, products, profile, wishlist
from app.services.seed import seed_database

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="MODAVÉ — Luxury Fashion E-Commerce Platform with Virtual Try-On & Curated Outfits",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount local project media assets (read-only originals + derived studio/overlay assets)
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
BACKEND_DIR = Path(__file__).resolve().parent.parent

images_dir = PROJECT_ROOT / "image"
video_dir = PROJECT_ROOT / "video"
derived_dir = BACKEND_DIR / "static" / "derived"
derived_dir.mkdir(parents=True, exist_ok=True)

if images_dir.exists():
    app.mount("/media/images", StaticFiles(directory=str(images_dir)), name="media-images")
if video_dir.exists():
    app.mount("/media/video", StaticFiles(directory=str(video_dir)), name="media-video")
app.mount("/media/derived", StaticFiles(directory=str(derived_dir)), name="media-derived")

app.include_router(auth.router)
app.include_router(products.router)
app.include_router(outfits.router)
app.include_router(cart.router)
app.include_router(orders.router)
app.include_router(profile.router)
app.include_router(wishlist.router)


@app.on_event("startup")
def on_startup():
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()


@app.get("/api/health")
def health_check():
    return {"status": "ok", "brand": "MODAVÉ"}
