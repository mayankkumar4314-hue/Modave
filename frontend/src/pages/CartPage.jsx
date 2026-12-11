import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { formatCurrency, resolveMediaUrl } from "../services/api";

export default function CartPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { cart, loading, updateQuantity, removeItem } = useCart();

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-modave-border bg-white p-10 shadow-card">
          <ShoppingBag className="mx-auto h-10 w-10 text-modave-rose" />
          <h1 className="mt-4 font-serif text-3xl font-semibold text-modave-ink">
            Your Shopping Bag
          </h1>
          <p className="mt-2 text-sm text-modave-muted">
            Sign in to view your saved pieces, apply curated outfit bundle savings, and
            proceed to checkout.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/login?next=/cart"
              className="rounded-full bg-modave-ink px-7 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-modave-rose"
            >
              Sign In
            </Link>
            <Link
              to="/shop"
              className="rounded-full border border-modave-border px-7 py-3 text-xs font-semibold uppercase tracking-widest text-modave-ink"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-modave-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-modave-rose">
          MODAVÉ Bag
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-modave-ink">
          Shopping Bag ({cart.item_count})
        </h1>
      </div>

      {loading && cart.items.length === 0 ? (
        <div className="mt-8 h-48 animate-pulse rounded-3xl bg-modave-cream" />
      ) : cart.items.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-modave-border bg-white p-14 text-center shadow-xs">
          <ShoppingBag className="mx-auto h-10 w-10 text-modave-pink" />
          <h2 className="mt-4 font-serif text-2xl font-semibold text-modave-ink">
            Your bag is currently empty
          </h2>
          <p className="mt-2 text-sm text-modave-muted">
            Discover individual luxury pieces or explore our curated complete outfits.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/shop"
              className="rounded-full bg-modave-ink px-7 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:bg-modave-rose"
            >
              Explore Collection
            </Link>
            <Link
              to="/outfits"
              className="rounded-full border border-modave-border bg-modave-cream px-7 py-3 text-xs font-semibold uppercase tracking-widest text-modave-ink"
            >
              View Curated Outfits
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Items List */}
          <div className="space-y-4 lg:col-span-8">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-4 rounded-2xl border border-modave-border bg-white p-4 shadow-xs sm:flex-row sm:items-center"
              >
                <Link
                  to={`/product/${item.product_id}`}
                  className="h-32 w-24 shrink-0 overflow-hidden rounded-xl bg-[#FCF8F4]"
                >
                  <img
                    src={resolveMediaUrl(item.product_image)}
                    alt={item.product_name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {item.outfit_name && (
                        <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-modave-cream px-2.5 py-0.5 text-[10px] font-semibold text-modave-rose">
                          <Sparkles className="h-3 w-3" />
                          From Look: {item.outfit_name}
                        </span>
                      )}
                      <Link to={`/product/${item.product_id}`}>
                        <h3 className="font-serif text-xl font-semibold text-modave-ink hover:text-modave-rose">
                          {item.product_name}
                        </h3>
                      </Link>
                      <p className="mt-1 text-xs text-modave-muted">
                        Size: <strong className="text-modave-ink">{item.size}</strong> &bull;
                        Colour:{" "}
                        <span className="inline-flex items-center gap-1 font-medium text-modave-ink">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full border border-black/15"
                            style={{ backgroundColor: item.color_hex }}
                          />
                          {item.color_name}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label="Remove item"
                      className="rounded-full p-1.5 text-modave-muted transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 rounded-full border border-modave-border bg-[#FFF9F5] px-2.5 py-1">
                      <button
                        type="button"
                        onClick={() =>
                          item.quantity > 1
                            ? updateQuantity(item.id, item.quantity - 1)
                            : removeItem(item.id)
                        }
                        aria-label="Decrease quantity"
                        className="rounded-full p-1 text-modave-ink hover:bg-modave-cream"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[20px] text-center text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        disabled={item.quantity >= item.stock_available}
                        aria-label="Increase quantity"
                        className="rounded-full p-1 text-modave-ink hover:bg-modave-cream disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-base font-semibold text-modave-ink">
                        {formatCurrency(item.line_total)}
                      </p>
                      <p className="text-[11px] text-modave-muted">
                        {formatCurrency(item.unit_price)} each
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Card */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 rounded-3xl border border-modave-border bg-white p-6 shadow-card">
              <h2 className="font-serif text-2xl font-semibold text-modave-ink">
                Order Summary
              </h2>

              <div className="mt-5 space-y-3 border-b border-modave-border pb-4 text-sm">
                <div className="flex justify-between text-modave-muted">
                  <span>Subtotal</span>
                  <span className="font-medium text-modave-ink">
                    {formatCurrency(cart.subtotal)}
                  </span>
                </div>

                {cart.discount_total > 0 && (
                  <div className="flex justify-between text-modave-rose">
                    <span>Curated Outfit Savings</span>
                    <span className="font-semibold">
                      -{formatCurrency(cart.discount_total)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-modave-muted">
                  <span>Express Delivery</span>
                  <span className="font-medium text-modave-ink">
                    {cart.shipping_fee === 0 ? "Complimentary" : formatCurrency(cart.shipping_fee)}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-modave-ink">Total Payable</span>
                <span className="font-serif text-3xl font-semibold text-modave-ink">
                  {formatCurrency(cart.total_amount)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => navigate("/checkout")}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-modave-ink py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-modave-rose"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="mt-3 text-center text-[11px] text-modave-muted">
                Totals verified securely by MODAVÉ server. Cash on Delivery supported.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
