import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Camera,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import api, { extractApiError, formatCurrency, resolveMediaUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem, showToast } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [product, setProduct] = useState(null);
  const [activeImage, setActiveImage] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    api
      .get(`/api/products/${id}`)
      .then((res) => {
        if (!active) return;
        const p = res.data;
        setProduct(p);
        setActiveImage(p.primary_image);
        const firstAvail = p.variants?.find((v) => v.stock_quantity > 0) || p.variants?.[0];
        if (firstAvail) {
          setSelectedColor(firstAvail.color_name);
          setSelectedSize(firstAvail.size);
        }
        setQuantity(1);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, "Product not found."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const activeVariant = useMemo(() => {
    if (!product?.variants) return null;
    return (
      product.variants.find(
        (v) => v.color_name === selectedColor && v.size === selectedSize
      ) || null
    );
  }, [product, selectedColor, selectedSize]);

  const maxStock = activeVariant ? activeVariant.stock_quantity : 0;

  useEffect(() => {
    if (maxStock > 0 && quantity > maxStock) {
      setQuantity(maxStock);
    }
  }, [maxStock, quantity]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      showToast("Please sign in to add items to your MODAVÉ bag.", "error");
      navigate(`/login?next=/product/${id}`);
      return;
    }
    if (!activeVariant || activeVariant.stock_quantity < 1) {
      showToast("Please choose an available size and colour.", "error");
      return;
    }
    setAdding(true);
    try {
      await addItem(product.id, activeVariant.id, quantity);
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      showToast("Sign in to save items to your wishlist.", "error");
      navigate(`/login?next=/product/${id}`);
      return;
    }
    const res = await toggleWishlist(product.id);
    if (res && typeof res.wishlisted === "boolean") {
      showToast(res.wishlisted ? "Saved to your wishlist." : "Removed from wishlist.");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-[3/4] animate-pulse rounded-3xl bg-modave-cream" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse rounded bg-modave-cream" />
            <div className="h-24 animate-pulse rounded bg-modave-cream" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold text-modave-ink">
          Piece Not Found
        </h1>
        <p className="mt-2 text-sm text-modave-muted">{error}</p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-modave-ink px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white"
        >
          Back to Catalogue
        </Link>
      </div>
    );
  }

  const hasDiscount =
    product.discount_price !== null && product.discount_price < product.price;
  const wishlisted = isWishlisted(product.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center gap-2 text-xs text-modave-muted">
        <Link to="/shop" className="inline-flex items-center gap-1 hover:text-modave-rose">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Catalogue
        </Link>
        <span>/</span>
        <Link
          to={`/shop?category=${product.category_slug}`}
          className="hover:text-modave-rose"
        >
          {product.category_name}
        </Link>
        <span>/</span>
        <span className="truncate font-medium text-modave-ink">{product.name}</span>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left Gallery */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-modave-border bg-white shadow-card">
            <img
              src={resolveMediaUrl(activeImage || product.primary_image)}
              alt={product.name}
              className="aspect-[3/4] w-full object-cover object-center"
            />
          </div>

          {product.images?.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
              {product.images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`h-24 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImage === imgUrl
                      ? "border-modave-rose shadow-sm"
                      : "border-modave-border opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={resolveMediaUrl(imgUrl)}
                    alt={`${product.name} view ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Info & Controls */}
        <div className="lg:col-span-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-modave-rose">
                {product.category_name}
              </p>
              <h1 className="mt-1 font-serif text-3xl font-semibold text-modave-ink sm:text-4xl">
                {product.name}
              </h1>
            </div>

            <button
              type="button"
              onClick={handleWishlist}
              aria-label="Toggle wishlist"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition ${
                wishlisted
                  ? "border-modave-rose bg-modave-rose text-white"
                  : "border-modave-border bg-white text-modave-ink hover:border-modave-rose hover:text-modave-rose"
              }`}
            >
              <Heart className={`h-4 w-4 ${wishlisted ? "fill-current" : ""}`} />
            </button>
          </div>

          {/* Price */}
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl font-semibold text-modave-ink">
              {formatCurrency(product.effective_price)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-base text-modave-muted line-through">
                  {formatCurrency(product.price)}
                </span>
                <span className="rounded-full bg-modave-pink/30 px-2.5 py-0.5 text-xs font-semibold text-modave-rose">
                  Save {formatCurrency(product.price - product.discount_price)}
                </span>
              </>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-modave-muted">
            {product.description}
          </p>

          {/* Prominent TRY NOW Banner CTA */}
          <div className="mt-6 rounded-2xl border border-modave-pink/60 bg-gradient-to-r from-[#F7EFE7] to-[#E8A6B5]/20 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-modave-rose">
                  <Sparkles className="h-3.5 w-3.5" />
                  Virtual Fitting Studio
                </p>
                <p className="mt-0.5 text-xs text-modave-muted">
                  Preview this piece on your live camera feed before buying.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/try-on?product=${product.id}`)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-modave-rose px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white shadow-sm transition hover:bg-modave-ink"
              >
                <Camera className="h-4 w-4" />
                TRY NOW
              </button>
            </div>
          </div>

          {/* Colour Selector */}
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-[0.16em] text-modave-ink">
                Colour
              </span>
              <span className="text-modave-muted">{selectedColor}</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {product.available_colors.map((c) => {
                const active = selectedColor === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-modave-rose bg-modave-cream text-modave-ink shadow-xs"
                        : "border-modave-border bg-white text-modave-muted hover:border-modave-ink"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selector */}
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-[0.16em] text-modave-ink">
                Select Size
              </span>
              {activeVariant && (
                <span
                  className={
                    activeVariant.stock_quantity > 0
                      ? "font-medium text-emerald-700"
                      : "font-medium text-red-600"
                  }
                >
                  {activeVariant.stock_quantity > 0
                    ? `${activeVariant.stock_quantity} in stock`
                    : "Out of stock"}
                </span>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {product.available_sizes.map((sz) => {
                const variantForSize = product.variants.find(
                  (v) => v.color_name === selectedColor && v.size === sz
                );
                const available = variantForSize && variantForSize.stock_quantity > 0;
                const active = selectedSize === sz;

                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={!available}
                    onClick={() => setSelectedSize(sz)}
                    className={`min-w-[52px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-modave-ink bg-modave-ink text-white"
                        : available
                        ? "border-modave-border bg-white text-modave-ink hover:border-modave-rose"
                        : "cursor-not-allowed border-modave-border/50 bg-modave-cream/40 text-modave-muted/50 line-through"
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Add to Cart */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <div className="inline-flex items-center justify-between rounded-full border border-modave-border bg-white px-3 py-2 sm:w-36">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="rounded-full p-1 text-modave-ink hover:bg-modave-cream disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                disabled={quantity >= maxStock}
                aria-label="Increase quantity"
                className="rounded-full p-1 text-modave-ink hover:bg-modave-cream disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!activeVariant || maxStock < 1 || adding}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-modave-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-modave-rose disabled:cursor-not-allowed disabled:bg-modave-muted/60"
            >
              <ShoppingBag className="h-4 w-4" />
              {adding
                ? "Adding to Bag..."
                : maxStock > 0
                ? "Add to Shopping Bag"
                : "Out of Stock"}
            </button>
          </div>

          {/* Fabric & Service Promises */}
          <div className="mt-8 space-y-3 border-t border-modave-border pt-6 text-xs text-modave-muted">
            {product.fabric_care && (
              <div className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-modave-rose" />
                <span>{product.fabric_care}</span>
              </div>
            )}
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-modave-rose" />
              <span>Complimentary shipping over ₹13,875 • Cash on Delivery available</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-modave-rose" />
              <span>14-day hassle-free returns with atelier tags intact</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
