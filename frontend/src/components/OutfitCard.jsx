import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Camera, Layers, ShoppingBag, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { formatCurrency, resolveMediaUrl } from "../services/api";

export default function OutfitCard({ outfit }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addOutfit, showToast } = useCart();
  const [adding, setAdding] = useState(false);

  const handleAddCompleteOutfit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast("Sign in to add this complete outfit to your bag.", "error");
      navigate(`/login?next=/outfits/${outfit.id}`);
      return;
    }
    setAdding(true);
    try {
      await addOutfit(outfit.id);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-3xl border border-modave-border bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-atelier">
      <Link
        to={`/outfits/${outfit.id}`}
        className="relative aspect-[3/4] w-full overflow-hidden bg-[#FCF8F4]"
      >
        <img
          src={resolveMediaUrl(outfit.image_url)}
          alt={outfit.name}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#252124]/65 via-transparent to-transparent" />

        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#FFF9F5]/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-modave-ink backdrop-blur-xs">
            {outfit.style_tag}
          </span>
          {outfit.discount_percentage > 0 && (
            <span className="rounded-full bg-modave-rose px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
              Bundle -{Math.round(outfit.discount_percentage)}%
            </span>
          )}
        </div>

        <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between text-white">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium">
            <Layers className="h-3.5 w-3.5 text-[#E8A6B5]" />
            {outfit.items?.length || 0} Curated Pieces
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              navigate(`/try-on?outfit=${outfit.id}`);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF9F5] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-modave-ink transition hover:bg-[#E8A6B5]"
          >
            <Camera className="h-3.5 w-3.5 text-modave-rose" />
            Try Look
          </button>
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <Link to={`/outfits/${outfit.id}`}>
            <h3 className="font-serif text-2xl font-semibold text-modave-ink transition-colors group-hover:text-modave-rose">
              {outfit.name}
            </h3>
          </Link>

          {/* Included items summary */}
          <div className="mt-3 space-y-1.5 border-y border-modave-border/70 py-3">
            {outfit.items?.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-xs"
              >
                <span className="truncate pr-2 text-modave-muted">
                  <span className="font-medium text-modave-ink">{item.role_label}:</span>{" "}
                  {item.product.name}
                </span>
                <span className="shrink-0 font-medium text-modave-ink">
                  {formatCurrency(item.product.effective_price)}
                </span>
              </div>
            ))}
          </div>

          {/* Pricing & Sizes */}
          <div className="mt-3 flex items-baseline justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-modave-rose">
                Complete Look Price
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold text-modave-ink">
                  {formatCurrency(outfit.bundle_price)}
                </span>
                {outfit.savings > 0 && (
                  <span className="text-xs text-modave-muted line-through">
                    {formatCurrency(outfit.individual_total)}
                  </span>
                )}
              </div>
            </div>
            {outfit.savings > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-modave-cream px-2.5 py-1 text-[11px] font-semibold text-modave-rose">
                <Sparkles className="h-3 w-3" />
                Save {formatCurrency(outfit.savings)}
              </span>
            )}
          </div>

          {outfit.available_sizes?.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1">
              <span className="mr-1 text-[10px] uppercase tracking-wider text-modave-muted">
                Sizes:
              </span>
              {outfit.available_sizes.map((sz) => (
                <span
                  key={sz}
                  className="rounded border border-modave-border bg-modave-bg px-1.5 py-0.5 text-[10px] font-medium text-modave-ink"
                >
                  {sz}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Link
            to={`/outfits/${outfit.id}`}
            className="flex items-center justify-center rounded-full border border-modave-ink/30 px-4 py-2.5 text-xs font-semibold tracking-wider text-modave-ink transition hover:border-modave-rose hover:text-modave-rose"
          >
            View Details
          </Link>
          <button
            type="button"
            onClick={handleAddCompleteOutfit}
            disabled={adding}
            className="flex items-center justify-center gap-1.5 rounded-full bg-modave-ink px-4 py-2.5 text-xs font-semibold tracking-wider text-white transition hover:bg-modave-rose disabled:opacity-60"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {adding ? "Adding..." : "Buy Outfit"}
          </button>
        </div>
      </div>
    </div>
  );
}
