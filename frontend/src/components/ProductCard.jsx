import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Camera, Heart, ShoppingBag } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { formatCurrency, resolveMediaUrl } from "../services/api";

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem, showToast } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [adding, setAdding] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const hasDiscount =
    product.discount_price !== null && product.discount_price < product.price;

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast("Please sign in to add pieces to your bag.", "error");
      navigate(`/login?next=/product/${product.id}`);
      return;
    }
    const defaultVariant = product.variants?.find((v) => v.stock_quantity > 0);
    if (!defaultVariant) {
      showToast("This piece is currently out of stock.", "error");
      return;
    }
    setAdding(true);
    try {
      await addItem(product.id, defaultVariant.id, 1);
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast("Sign in to save pieces to your wishlist.", "error");
      navigate(`/login?next=/product/${product.id}`);
      return;
    }
    const res = await toggleWishlist(product.id);
    if (res && typeof res.wishlisted === "boolean") {
      showToast(res.wishlisted ? "Saved to your wishlist." : "Removed from wishlist.");
    }
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-modave-border/80 bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-atelier">
      {/* Image Frame */}
      <Link
        to={`/product/${product.id}`}
        className="relative aspect-[3/4] w-full overflow-hidden bg-[#FCF8F4]"
      >
        <img
          src={resolveMediaUrl(product.primary_image)}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
        />

        {/* Top Badges */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {hasDiscount && (
            <span className="rounded-full bg-modave-rose px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
              Save {Math.round(((product.price - product.discount_price) / product.price) * 100)}%
            </span>
          )}
          {!product.is_available && (
            <span className="rounded-full bg-modave-ink/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
              Sold Out
            </span>
          )}
        </div>

        {/* Wishlist Icon */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border transition ${
            wishlisted
              ? "border-modave-rose bg-modave-rose text-white"
              : "border-white/70 bg-white/85 text-modave-ink backdrop-blur-xs hover:border-modave-rose hover:text-modave-rose"
          }`}
        >
          <Heart className={`h-4 w-4 ${wishlisted ? "fill-current" : ""}`} />
        </button>

        {/* Prominent TRY NOW Button overlay */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            navigate(`/try-on?product=${product.id}`);
          }}
          className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-1.5 rounded-full bg-[#FFF9F5]/95 px-3 py-2 text-xs font-semibold tracking-[0.08em] text-modave-ink shadow-md backdrop-blur-xs transition hover:bg-modave-rose hover:text-white"
        >
          <Camera className="h-3.5 w-3.5 text-modave-rose group-hover:text-current" />
          TRY NOW
        </button>
      </Link>

      {/* Details */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-modave-muted">
            {product.category_name}
          </p>
          <Link to={`/product/${product.id}`}>
            <h3 className="mt-1 line-clamp-1 font-serif text-lg font-semibold text-modave-ink transition-colors group-hover:text-modave-rose">
              {product.name}
            </h3>
          </Link>

          {/* Price */}
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-sm font-semibold text-modave-ink">
              {formatCurrency(product.effective_price)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-modave-muted line-through">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          {/* Available Sizes */}
          {product.available_sizes?.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1">
              {product.available_sizes.map((sz) => (
                <span
                  key={sz}
                  className="rounded-md border border-modave-border bg-modave-bg px-1.5 py-0.5 text-[10px] font-medium text-modave-muted"
                >
                  {sz}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Add to Cart */}
        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={!product.is_available || adding}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-modave-ink px-4 py-2 text-xs font-medium tracking-[0.08em] text-white transition hover:bg-modave-rose disabled:cursor-not-allowed disabled:bg-modave-muted/50"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          {adding ? "Adding..." : product.is_available ? "Add to Cart" : "Out of Stock"}
        </button>
      </div>
    </div>
  );
}
