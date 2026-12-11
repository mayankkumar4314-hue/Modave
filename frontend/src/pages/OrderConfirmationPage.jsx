import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, MapPin, Package, Truck } from "lucide-react";
import api, { formatCurrency, resolveMediaUrl } from "../services/api";

export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/api/orders/${orderId}`)
      .then((res) => setOrder(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="h-64 animate-pulse rounded-3xl bg-modave-cream" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold">Order Not Found</h1>
        <Link
          to="/profile"
          className="mt-6 inline-block rounded-full bg-modave-ink px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white"
        >
          View Order History
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-modave-border bg-white p-8 shadow-atelier sm:p-10">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-modave-cream text-modave-rose">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-modave-rose">
            Thank You For Shopping With MODAVÉ
          </p>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-modave-ink">
            Order Confirmed
          </h1>
          <p className="mt-2 text-sm text-modave-muted">
            Order Reference:{" "}
            <strong className="font-mono text-modave-ink">{order.order_number}</strong>
          </p>
        </div>

        <div className="mt-8 grid gap-4 rounded-2xl border border-modave-border bg-[#FFF9F5] p-5 sm:grid-cols-2">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-modave-rose">
              <MapPin className="h-3.5 w-3.5" />
              Shipping Destination
            </p>
            <p className="mt-2 text-sm font-semibold text-modave-ink">
              {order.customer_name}
            </p>
            <p className="text-xs text-modave-muted">{order.phone}</p>
            <p className="mt-1 text-xs text-modave-muted">
              {order.shipping_address}, {order.city}, {order.state} — {order.pin_code}
            </p>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-modave-rose">
              <Truck className="h-3.5 w-3.5" />
              Payment &amp; Status
            </p>
            <p className="mt-2 text-sm font-semibold text-modave-ink">{order.status}</p>
            <p className="text-xs text-modave-muted">Method: {order.payment_method}</p>
            <p className="mt-1 text-xs text-modave-muted">
              Placed: {new Date(order.created_at).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-modave-ink">
            <Package className="h-4 w-4 text-modave-rose" />
            Items Ordered
          </h2>
          <div className="mt-3 divide-y divide-modave-border">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center gap-4 py-3">
                <img
                  src={resolveMediaUrl(item.product_image)}
                  alt={item.product_name}
                  className="h-16 w-12 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-modave-ink">
                    {item.product_name}
                  </p>
                  <p className="text-xs text-modave-muted">
                    Size: {item.size} &bull; Colour: {item.color_name} &bull; Qty: {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold text-modave-ink">
                  {formatCurrency(item.line_total)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-1.5 border-t border-modave-border pt-4 text-sm">
            <div className="flex justify-between text-modave-muted">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {order.discount_total > 0 && (
              <div className="flex justify-between text-modave-rose">
                <span>Bundle Discount</span>
                <span>-{formatCurrency(order.discount_total)}</span>
              </div>
            )}
            <div className="flex justify-between text-modave-muted">
              <span>Delivery</span>
              <span>
                {order.shipping_fee === 0 ? "Complimentary" : formatCurrency(order.shipping_fee)}
              </span>
            </div>
            <div className="flex justify-between pt-2 text-base font-bold text-modave-ink">
              <span>Total Amount</span>
              <span>{formatCurrency(order.total_amount)}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/profile"
            className="rounded-full bg-modave-ink px-7 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-modave-rose"
          >
            View Order History
          </Link>
          <Link
            to="/shop"
            className="rounded-full border border-modave-border bg-white px-7 py-3 text-xs font-semibold uppercase tracking-widest text-modave-ink"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
