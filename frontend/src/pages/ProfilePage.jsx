import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  Save,
  User,
} from "lucide-react";
import api, { extractApiError, formatCurrency, resolveMediaUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import ProductCard from "../components/ProductCard";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, refreshUser } = useAuth();
  const { showToast } = useCart();
  const { wishlistItems } = useWishlist();

  const [tab, setTab] = useState("profile"); // profile | orders | wishlist
  const [orders, setOrders] = useState([]);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState({
    full_name: user?.full_name || "",
    phone: "",
    address_line: "",
    city: "",
    state: "",
    pin_code: "",
  });

  useEffect(() => {
    Promise.all([api.get("/api/profile"), api.get("/api/orders")])
      .then(([profRes, ordRes]) => {
        const p = profRes.data;
        setFullName(p.full_name || "");
        setPhone(p.phone || "");
        if (p.default_address) {
          setAddress({
            full_name: p.default_address.full_name || "",
            phone: p.default_address.phone || "",
            address_line: p.default_address.address_line || "",
            city: p.default_address.city || "",
            state: p.default_address.state || "",
            pin_code: p.default_address.pin_code || "",
          });
        } else {
          setAddress((prev) => ({
            ...prev,
            full_name: p.full_name || "",
            phone: p.phone || "",
          }));
        }
        setOrders(ordRes.data);
      })
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const hasAddress =
        address.address_line.trim() &&
        address.city.trim() &&
        address.state.trim() &&
        address.pin_code.trim();

      await api.put("/api/profile", {
        full_name: fullName,
        phone,
        address: hasAddress
          ? {
              full_name: address.full_name || fullName,
              phone: address.phone || phone || "0000000000",
              address_line: address.address_line,
              city: address.city,
              state: address.state,
              pin_code: address.pin_code,
            }
          : null,
      });
      await refreshUser();
      showToast("Profile and shipping details updated.");
    } catch (err) {
      showToast(extractApiError(err, "Unable to update profile."), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast("Signed out safely.");
    navigate("/", { replace: true });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-modave-border pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-modave-rose">
            Client Account
          </p>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-modave-ink">
            Welcome, {user?.full_name}
          </h1>
          <p className="text-xs text-modave-muted">{user?.email}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 self-start rounded-full border border-modave-border bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-modave-ink transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("profile")}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
            tab === "profile"
              ? "bg-modave-ink text-white"
              : "border border-modave-border bg-white text-modave-ink hover:border-modave-rose"
          }`}
        >
          <User className="h-3.5 w-3.5" />
          Profile &amp; Address
        </button>
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
            tab === "orders"
              ? "bg-modave-ink text-white"
              : "border border-modave-border bg-white text-modave-ink hover:border-modave-rose"
          }`}
        >
          <Package className="h-3.5 w-3.5" />
          Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("wishlist")}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
            tab === "wishlist"
              ? "bg-modave-ink text-white"
              : "border border-modave-border bg-white text-modave-ink hover:border-modave-rose"
          }`}
        >
          <Heart className="h-3.5 w-3.5" />
          Wishlist ({wishlistItems.length})
        </button>
      </div>

      {/* Tab Content */}
      {tab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="mt-6 rounded-3xl border border-modave-border bg-white p-6 shadow-card sm:p-8"
        >
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-modave-ink">
                Personal Information
              </h2>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                    Email
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ""}
                    className="w-full cursor-not-allowed rounded-xl border border-modave-border bg-modave-cream/50 px-4 py-2.5 text-sm text-modave-muted"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 014 8820"
                    className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-modave-ink">
                <MapPin className="h-5 w-5 text-modave-rose" />
                Default Shipping Address
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                    Street Address
                  </label>
                  <input
                    type="text"
                    value={address.address_line}
                    onChange={(e) =>
                      setAddress((prev) => ({ ...prev, address_line: e.target.value }))
                    }
                    placeholder="412 Rosemont Avenue, Suite 4B"
                    className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                    City
                  </label>
                  <input
                    type="text"
                    value={address.city}
                    onChange={(e) =>
                      setAddress((prev) => ({ ...prev, city: e.target.value }))
                    }
                    className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                    State
                  </label>
                  <input
                    type="text"
                    value={address.state}
                    onChange={(e) =>
                      setAddress((prev) => ({ ...prev, state: e.target.value }))
                    }
                    className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                    PIN / Postal Code
                  </label>
                  <input
                    type="text"
                    value={address.pin_code}
                    onChange={(e) =>
                      setAddress((prev) => ({ ...prev, pin_code: e.target.value }))
                    }
                    className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
                    Delivery Contact
                  </label>
                  <input
                    type="tel"
                    value={address.phone}
                    onChange={(e) =>
                      setAddress((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-modave-rose focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-modave-ink px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-modave-rose disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Profile Changes"}
          </button>
        </form>
      )}

      {tab === "orders" && (
        <div className="mt-6 space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-3xl border border-modave-border bg-white p-12 text-center">
              <Package className="mx-auto h-9 w-9 text-modave-pink" />
              <h2 className="mt-3 font-serif text-2xl font-semibold">No Orders Yet</h2>
              <p className="mt-1 text-sm text-modave-muted">
                Your confirmed MODAVÉ orders will appear here.
              </p>
              <Link
                to="/shop"
                className="mt-5 inline-block rounded-full bg-modave-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-white"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-2xl border border-modave-border bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-modave-border pb-3">
                  <div>
                    <p className="font-mono text-sm font-semibold text-modave-ink">
                      {ord.order_number}
                    </p>
                    <p className="text-xs text-modave-muted">
                      Placed {new Date(ord.created_at).toLocaleDateString()} &bull;{" "}
                      {ord.payment_method}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-modave-cream px-3 py-1 text-xs font-semibold text-modave-rose">
                      {ord.status}
                    </span>
                    <span className="text-base font-bold text-modave-ink">
                      {formatCurrency(ord.total_amount)}
                    </span>
                    <Link
                      to={`/orders/${ord.order_number}`}
                      className="rounded-full border border-modave-border px-3.5 py-1.5 text-xs font-semibold text-modave-ink hover:border-modave-rose hover:text-modave-rose"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-3">
                  {ord.items.map((it) => (
                    <div key={it.id} className="flex items-center gap-2 text-xs text-modave-muted">
                      <img
                        src={resolveMediaUrl(it.product_image)}
                        alt={it.product_name}
                        className="h-10 w-8 rounded object-cover"
                      />
                      <span>
                        {it.product_name} ({it.size}) &times;{it.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "wishlist" && (
        <div className="mt-6">
          {wishlistItems.length === 0 ? (
            <div className="rounded-3xl border border-modave-border bg-white p-12 text-center">
              <Heart className="mx-auto h-9 w-9 text-modave-pink" />
              <h2 className="mt-3 font-serif text-2xl font-semibold">Wishlist is Empty</h2>
              <p className="mt-1 text-sm text-modave-muted">
                Tap the heart icon on any piece to curate your personal wishlist.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {wishlistItems.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
