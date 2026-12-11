import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Lock, Truck } from "lucide-react";
import api, { extractApiError, formatCurrency, resolveMediaUrl } from "../services/api";
import { useCart } from "../context/CartContext";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, refreshCart, clearCartLocal, showToast } = useCart();

  const [form, setForm] = useState({
    customer_name: "",
    phone: "",
    shipping_address: "",
    city: "",
    state: "",
    pin_code: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/api/profile")
      .then((res) => {
        const prof = res.data;
        const addr = prof.default_address;
        setForm({
          customer_name: addr?.full_name || prof.full_name || "",
          phone: addr?.phone || prof.phone || "",
          shipping_address: addr?.address_line || "",
          city: addr?.city || "",
          state: addr?.state || "",
          pin_code: addr?.pin_code || "",
        });
      })
      .catch(() => {});
  }, []);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/api/orders", form);
      clearCartLocal();
      await refreshCart();
      showToast(`Order ${data.order_number} confirmed!`);
      navigate(`/orders/${data.order_number}`, { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Unable to place order. Please review your details."));
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-modave-border bg-white p-10 shadow-card">
          <h1 className="font-serif text-3xl font-semibold text-modave-ink">
            Your Bag Is Empty
          </h1>
          <p className="mt-2 text-sm text-modave-muted">
            Add curated pieces or outfits to your bag before checking out.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-block rounded-full bg-modave-ink px-7 py-3 text-xs font-semibold uppercase tracking-widest text-white"
          >
            Browse Collection
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-modave-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-modave-rose">
          MODAVÉ Checkout
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-modave-ink">
          Shipping &amp; Order Confirmation
        </h1>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Shipping Form */}
        <form
          onSubmit={handlePlaceOrder}
          className="rounded-3xl border border-modave-border bg-white p-6 shadow-card sm:p-8 lg:col-span-7"
        >
          <h2 className="font-serif text-2xl font-semibold text-modave-ink">
            Delivery Details
          </h2>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={form.customer_name}
                onChange={handleChange("customer_name")}
                placeholder="Full recipient name"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={handleChange("phone")}
                placeholder="+1 555 014 8820"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                Shipping Address *
              </label>
              <input
                type="text"
                required
                value={form.shipping_address}
                onChange={handleChange("shipping_address")}
                placeholder="Street, apartment, suite"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                City *
              </label>
              <input
                type="text"
                required
                value={form.city}
                onChange={handleChange("city")}
                placeholder="New York"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                State / Region *
              </label>
              <input
                type="text"
                required
                value={form.state}
                onChange={handleChange("state")}
                placeholder="NY"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                PIN / Postal Code *
              </label>
              <input
                type="text"
                required
                value={form.pin_code}
                onChange={handleChange("pin_code")}
                placeholder="10012"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
              />
            </div>
          </div>

          {/* Payment Method (MVP: Cash on Delivery) */}
          <div className="mt-7 border-t border-modave-border pt-6">
            <h3 className="font-serif text-xl font-semibold text-modave-ink">
              Payment Method
            </h3>
            <div className="mt-3 flex items-center justify-between rounded-2xl border-2 border-modave-rose bg-modave-cream/45 p-4">
              <div className="flex items-center gap-3">
                <Truck className="h-5 w-5 text-modave-rose" />
                <div>
                  <p className="text-sm font-semibold text-modave-ink">
                    Cash on Delivery (COD)
                  </p>
                  <p className="text-xs text-modave-muted">
                    Pay upon delivery when your MODAVÉ parcel arrives.
                  </p>
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-modave-rose" />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-modave-ink py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-modave-rose disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? "Confirming Order..."
              : `Place Order • ${formatCurrency(cart.total_amount)}`}
          </button>
        </form>

        {/* Order Review */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-modave-border bg-white p-6 shadow-card">
            <h2 className="font-serif text-2xl font-semibold text-modave-ink">
              In Your Parcel ({cart.item_count})
            </h2>

            <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 border-b border-modave-border/60 pb-3"
                >
                  <img
                    src={resolveMediaUrl(item.product_image)}
                    alt={item.product_name}
                    className="h-16 w-12 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-modave-ink">
                      {item.product_name}
                    </p>
                    <p className="text-xs text-modave-muted">
                      {item.size} • {item.color_name} • Qty {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-modave-ink">
                    {formatCurrency(item.line_total)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-b border-modave-border pb-4 text-sm">
              <div className="flex justify-between text-modave-muted">
                <span>Subtotal</span>
                <span>{formatCurrency(cart.subtotal)}</span>
              </div>
              {cart.discount_total > 0 && (
                <div className="flex justify-between text-modave-rose">
                  <span>Outfit Bundle Discount</span>
                  <span>-{formatCurrency(cart.discount_total)}</span>
                </div>
              )}
              <div className="flex justify-between text-modave-muted">
                <span>Delivery</span>
                <span>
                  {cart.shipping_fee === 0 ? "Complimentary" : formatCurrency(cart.shipping_fee)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <span className="font-semibold text-modave-ink">Final Payable</span>
              <span className="font-serif text-3xl font-semibold text-modave-ink">
                {formatCurrency(cart.total_amount)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
