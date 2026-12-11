"""
Non-destructive asset preparation script for MODAVE.
Reads original files from ../image/ (read-only) and creates clean cropped
product studio images and transparent PNG overlays for Virtual Try-On
inside backend/static/derived/.
"""

import os
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
IMAGE_DIR = os.path.join(BASE_DIR, "image")
OUT_DIR = os.path.join(BASE_DIR, "backend", "static", "derived")
os.makedirs(OUT_DIR, exist_ok=True)


def floodfill_remove_bg(
    pil_img: Image.Image,
    tol: int = 16,
    max_chroma: int = 16,
    min_lum: int = 135,
    max_lum: int = 255,
    feather: bool = True,
) -> Image.Image:
    """Remove studio background via border flood-fill so interior/white fabrics stay intact."""
    rgba = pil_img.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.int16)

    visited = np.zeros((h, w), dtype=bool)
    bg_mask = np.zeros((h, w), dtype=bool)
    q = deque()

    # Seed from all 4 borders
    for x in range(w):
        q.append((0, x))
        q.append((h - 1, x))
        visited[0, x] = True
        visited[h - 1, x] = True
    for y in range(1, h - 1):
        q.append((y, 0))
        q.append((y, w - 1))
        visited[y, 0] = True
        visited[y, w - 1] = True

    def is_bg_pixel(r: int, g: int, b: int) -> bool:
        chroma = max(r, g, b) - min(r, g, b)
        lum = (r + g + b) // 3
        return chroma <= max_chroma and min_lum <= lum <= max_lum

    while q:
        cy, cx = q.popleft()
        r, g, b = int(rgb[cy, cx, 0]), int(rgb[cy, cx, 1]), int(rgb[cy, cx, 2])
        if not is_bg_pixel(r, g, b):
            continue
        bg_mask[cy, cx] = True
        ref_lum = (r + g + b) // 3
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                visited[ny, nx] = True
                nr, ng, nb = int(rgb[ny, nx, 0]), int(rgb[ny, nx, 1]), int(rgb[ny, nx, 2])
                if is_bg_pixel(nr, ng, nb):
                    nlum = (nr + ng + nb) // 3
                    if abs(nlum - ref_lum) <= tol:
                        q.append((ny, nx))

    alpha = np.where(bg_mask, 0, 255).astype(np.uint8)
    alpha_img = Image.fromarray(alpha, mode="L")
    if feather:
        alpha_img = alpha_img.filter(ImageFilter.GaussianBlur(radius=0.6))
    arr[:, :, 3] = np.array(alpha_img)
    return Image.fromarray(arr, mode="RGBA")


def trim_transparent(pil_img: Image.Image, pad: int = 12) -> Image.Image:
    """Crop transparent margins tightly with padding."""
    bbox = pil_img.getbbox()
    if not bbox:
        return pil_img
    x0, y0, x1, y1 = bbox
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(pil_img.width, x1 + pad)
    y1 = min(pil_img.height, y1 + pad)
    return pil_img.crop((x0, y0, x1, y1))


def put_on_cream_studio(rgba_img: Image.Image, size=(600, 800), bg=(252, 248, 244, 255)) -> Image.Image:
    """Center a transparent RGBA garment nicely onto a soft luxury cream studio canvas."""
    trimmed = trim_transparent(rgba_img, pad=8)
    canvas = Image.new("RGBA", size, bg)
    max_w = int(size[0] * 0.84)
    max_h = int(size[1] * 0.86)
    ratio = min(max_w / trimmed.width, max_h / trimmed.height)
    new_size = (max(1, int(trimmed.width * ratio)), max(1, int(trimmed.height * ratio)))
    resized = trimmed.resize(new_size, Image.Resampling.LANCZOS)
    ox = (size[0] - new_size[0]) // 2
    oy = (size[1] - new_size[1]) // 2
    canvas.paste(resized, (ox, oy), resized)
    return canvas.convert("RGB")


def save_both(rgba_img: Image.Image, name: str):
    """Save both transparent try-on PNG and clean studio product JPG."""
    trimmed = trim_transparent(rgba_img, pad=10)
    trimmed.save(os.path.join(OUT_DIR, f"{name}_overlay.png"), "PNG")
    studio = put_on_cream_studio(trimmed)
    studio.save(os.path.join(OUT_DIR, f"{name}_studio.jpg"), "JPEG", quality=92)


def process_coquette_flatlay():
    """Extract garments & accessories from 84a15f3e93a3bb3eba313c703c1d356b.jpg (736x1104)."""
    src = Image.open(os.path.join(IMAGE_DIR, "84a15f3e93a3bb3eba313c703c1d356b.jpg"))
    w, h = src.size  # 736 x 1104

    # 1. Cream Bow Cardigan + Burgundy Top
    cardigan = src.crop((int(w * 0.18), int(h * 0.02), int(w * 0.74), int(h * 0.44)))
    save_both(floodfill_remove_bg(cardigan, tol=8, max_chroma=8, min_lum=246, max_lum=255), "bow_cardigan")

    # 2. High-Rise Wide-Leg Denim
    jeans = src.crop((int(w * 0.21), int(h * 0.24), int(w * 0.76), int(h * 0.94)))
    save_both(floodfill_remove_bg(jeans, tol=10, max_chroma=10, min_lum=244, max_lum=255), "coquette_denim")

    # 3. Cream Bow Clasp Baguette Bag
    bag = src.crop((int(w * 0.66), int(h * 0.19), int(w * 0.98), int(h * 0.49)))
    save_both(floodfill_remove_bg(bag, tol=8, max_chroma=8, min_lum=246, max_lum=255), "bow_shoulder_bag")

    # 4. Pearl & Bow Jewelry Set (earrings)
    jewelry = src.crop((int(w * 0.67), int(h * 0.05), int(w * 0.81), int(h * 0.14)))
    save_both(floodfill_remove_bg(jewelry, tol=8, max_chroma=8, min_lum=246, max_lum=255), "pearl_bow_earrings")

    # 5. Burgundy Silk Scrunchie
    scrunchie = src.crop((int(w * 0.05), int(h * 0.39), int(w * 0.23), int(h * 0.51)))
    save_both(floodfill_remove_bg(scrunchie, tol=10, max_chroma=10, min_lum=244, max_lum=255), "burgundy_scrunchie")


def process_breton_flatlay():
    """Extract garments & tote from download (2).png (1152x2048)."""
    src = Image.open(os.path.join(IMAGE_DIR, "download (2).png")).convert("RGBA")
    w, h = src.size  # 1152 x 2048

    # 1. Off-Shoulder Breton Striped Knit Sweater
    sweater = src.crop((int(w * 0.13), int(h * 0.02), int(w * 0.92), int(h * 0.46)))
    save_both(floodfill_remove_bg(sweater, tol=8, max_chroma=8, min_lum=246, max_lum=255), "breton_sweater")

    # 2. Relaxed Coastal Wide-Leg Jeans
    jeans = src.crop((int(w * 0.18), int(h * 0.29), int(w * 0.75), int(h * 0.97)))
    save_both(floodfill_remove_bg(jeans, tol=10, max_chroma=10, min_lum=244, max_lum=255), "coastal_wide_jeans")

    # 3. Los Angeles Navy Canvas Tote
    tote = src.crop((int(w * 0.58), int(h * 0.04), int(w * 0.83), int(h * 0.48)))
    save_both(floodfill_remove_bg(tote, tol=10, max_chroma=10, min_lum=244, max_lum=255), "la_navy_tote")


def process_grid_outfits():
    """Extract 12 curated outfits and upper/lower garments from download (1).png (1152x2048)."""
    src = Image.open(os.path.join(IMAGE_DIR, "download (1).png")).convert("RGBA")
    w, h = src.size  # 1152 x 2048
    cols = 4
    rows = 3
    cw = w // cols  # 288
    rh = h // rows  # 682

    grid_names = [
        # Row 0
        "grid_navy_crewneck",
        "grid_white_poplin_brown",
        "grid_ny_sweatshirt",
        "grid_black_leather_crop",
        # Row 1
        "grid_onyx_zip_hoodie",
        "grid_sand_overshirt",
        "grid_moto_leather_white",
        "grid_heather_zip_hoodie",
        # Row 2
        "grid_argyle_vest",
        "grid_burgundy_wrap",
        "grid_cargo_hoodie",
        "grid_jersey_79",
    ]

    for idx, name in enumerate(grid_names):
        r = idx // cols
        c = idx % cols
        x0 = c * cw + (4 if c > 0 else 0)
        y0 = r * rh + (4 if r > 0 else 0)
        x1 = ((c + 1) * cw - 4) if c < cols - 1 else w
        y1 = ((r + 1) * rh - 4) if r < rows - 1 else h

        cell = src.crop((x0, y0, x1, y1))
        clean_full = floodfill_remove_bg(cell, tol=18, max_chroma=14, min_lum=132, max_lum=222)
        save_both(clean_full, f"{name}_full")

        # Also extract upper torso garment (top ~42% of cell)
        ch = cell.height
        upper = cell.crop((0, 0, cell.width, int(ch * 0.43)))
        clean_upper = floodfill_remove_bg(upper, tol=18, max_chroma=14, min_lum=132, max_lum=222)
        save_both(clean_upper, f"{name}_top")

        # Extract lower garment (bottoms, ~30% to ~95%)
        lower = cell.crop((0, int(ch * 0.30), cell.width, int(ch * 0.94)))
        clean_lower = floodfill_remove_bg(lower, tol=18, max_chroma=14, min_lum=132, max_lum=222)
        save_both(clean_lower, f"{name}_bottom")


if __name__ == "__main__":
    process_coquette_flatlay()
    process_breton_flatlay()
    process_grid_outfits()
    print("Derived assets generated in:", OUT_DIR)
    print("Total files:", len(os.listdir(OUT_DIR)))
