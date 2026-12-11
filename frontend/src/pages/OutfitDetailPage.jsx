import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Camera,
  Check,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import api, { extractApiError, formatCurrency, resolveMediaUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function OutfitDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem, addOutfit, showToast } = useCart();

  const [outfit, setOutfit] = useState(null);
  const [selectedVariants, setSelectedVariants] = useState({});
  const [loading, setLoading] = useState(true);
  const [addingAll, setAddingAll] = useState(false);
  const [addingItemId, setAddingItemId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/api/outfits/${id}`)
      .then((res) => {
        if (!active) return;
        const data = res.data;
        setOutfit(data);
        const defaults = {};
        data.items?.forEach((item) => {
          const v =
            item.product.variants?.find((vr) => vr.stock_quantity > 0) ||
            item.product.variants?.[0];
          if (v) defaults[item.product.id] = v.id;
        });
        setSelectedVariants(defaults);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, "Curated outfit not found."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleBuyOutfit = async () => {
    if (!isAuthenticated) {
      showToast("Please sign in to purchase this complete outfit.", "error");
      navigate(`/login?next=/outfits/${id}`);
      return;
    }
    setAddingAll(true);
    try {
      const selections = outfit.items.map((item) => ({
        product_id: item.product.id,
        variant_id: selectedVariants[item.product.id] || null,
      }));
      await addOutfit(outfit.id, selections);
    } finally {
      setAddingAll(false);
    }
  };

  const handleBuyIndividual = async (product) => {
    if (!isAuthenticated) {
      showToast("Please sign in to add items to your bag.", "error");
      navigate(`/login?next=/outfits/${id}`);
      return;
    }
    const variantId = selectedVariants[product.id];
    if (!variantId) {
      showToast("Please select a size/variant.", "error");
      return;
    }
    setAddingItemId(product.id);
    try {
      await addItem(product.id, variantId, 1);
    } finally {
      setAddingItemId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-[520px] animate-pulse rounded-3xl bg-modave-cream" />
      </div>
    );
  }

  if (error || !outfit) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold">Outfit Not Found</h1>
        <p className="mt-2 text-sm text-modave-muted">{error}</p>
        <Link
          to="/outfits"
          className="mt-6 inline-block rounded-full bg-modave-ink px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white"
        >
          Back to Outfits
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/outfits"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-modave-muted hover:text-modave-rose"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Curated Outfits
      </Link>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Complete Outfit Photo */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 overflow-hidden rounded-3xl border border-modave-border bg-white shadow-atelier">
            <img
              src={resolveMediaUrl(outfit.image_url)}
              alt={outfit.name}
              className="aspect-[3/4] w-full object-cover object-center"
            />
            <div className="border-t border-modave-border bg-[#FFF9F5] p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-modave-rose">
                    Complete Look Bundle
                  </p>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <span className="text-2xl font-bold text-modave-ink">
                      {formatCurrency(outfit.bundle_price)}
                    </span>
                    {outfit.savings > 0 && (
                      <span className="text-sm text-modave-muted line-through">
                        {formatCurrency(outfit.individual_total)}
                      </span>
                    )}
                  </div>
                </div>
                {outfit.savings > 0 && (
                  <span className="rounded-full bg-modave-pink/35 px-3 py-1 text-xs font-semibold text-modave-rose">
                    Save {formatCurrency(outfit.savings)}
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/try-on?outfit=${outfit.id}`)}
                  className="flex items-center justify-center gap-2 rounded-full border border-modave-rose bg-white py-3 text-xs font-semibold uppercase tracking-wider text-modave-rose transition hover:bg-modave-rose hover:text-white"
                >
                  <Camera className="h-4 w-4" />
                  Try Complete Look
                </button>
                <button
                  type="button"
                  onClick={handleBuyOutfit}
                  disabled={addingAll}
                  className="flex items-center justify-center gap-2 rounded-full bg-modave-ink py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-modave-rose disabled:opacity-60"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {addingAll ? "Adding..." : "Add Full Outfit"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Included Pieces Breakdown */}
        <div className="lg:col-span-7">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-modave-cream px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-modave-rose">
            <Sparkles className="h-3.5 w-3.5" />
            {outfit.style_tag}
          </span>
          <h1 className="mt-3 font-serif text-4xl font-semibold text-modave-ink">
            {outfit.name}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-modave-muted">
            {outfit.description}
          </p>

          <div className="mt-8">
            <h2 className="font-serif text-2xl font-semibold text-modave-ink">
              Pieces Included in This Look ({outfit.items?.length || 0})
            </h2>
            <p className="mt-1 text-xs text-modave-muted">
              Select your preferred size for each item below—purchase the complete bundle for{" "}
              <strong className="text-modave-rose">
                {Math.round(outfit.discount_percentage)}% off
              </strong>{" "}
              or shop individual garments.
            </p>

            <div className="mt-5 space-y-4">
              {outfit.items?.map((item) => {
                const p = item.product;
                const availVariants = p.variants?.filter((v) => v.stock_quantity > 0) || [];
                const chosenId = selectedVariants[p.id];

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-4 rounded-2xl border border-modave-border bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                  >
                    <Link
                      to={`/product/${p.id}`}
                      className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-[#FCF8F4]"
                    >
                      <img
                        src={resolveMediaUrl(p.primary_image)}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-modave-rose">
                            {item.role_label}
                          </span>
                          <Link to={`/product/${p.id}`}>
                            <h3 className="font-serif text-xl font-semibold text-modave-ink hover:text-modave-rose">
                              {p.name}
                            </h3>
                          </Link>
                        </div>
                        <span className="text-base font-semibold text-modave-ink">
                          {formatCurrency(p.effective_price)}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2.5">
                        <select
                          value={chosenId || ""}
                          onChange={(e) =>
                            setSelectedVariants((prev) => ({
                              ...prev,
                              [p.id]: Number(e.target.value),
                            }))
                          }
                          aria-label={`Select size for ${p.name}`}
                          className="rounded-full border border-modave-border bg-[#FFF9F5] px-3 py-1.5 text-xs font-medium text-modave-ink focus:border-modave-rose focus:outline-none"
                        >
                          {availVariants.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.size} • {v.color_name} ({v.stock_quantity} left)
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => navigate(`/try-on?product=${p.id}`)}
                          className="inline-flex items-center gap-1 rounded-full border border-modave-border px-3 py-1.5 text-xs font-medium text-modave-ink transition hover:border-modave-rose hover:text-modave-rose"
                        >
                          <Camera className="h-3 w-3" />
                          Try Piece
                        </button>

                        <button
                          type="button"
                          onClick={() => handleBuyIndividual(p)}
                          disabled={addingItemId === p.id}
                          className="inline-flex items-center gap-1 rounded-full bg-modave-cream px-3.5 py-1.5 text-xs font-semibold text-modave-ink transition hover:bg-modave-ink hover:text-white"
                        >
                          <Check className="h-3 w-3" />
                          {addingItemId === p.id ? "Adding..." : "Buy Piece"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
