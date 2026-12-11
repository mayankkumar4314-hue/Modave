import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Camera,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "Women", to: "/shop?category=women" },
  { label: "Men", to: "/shop?category=men" },
  { label: "Kids", to: "/shop?category=kids" },
  { label: "Accessories", to: "/shop?category=accessories" },
  { label: "Outfits", to: "/outfits" },
];

export default function Navbar() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { cart } = useCart();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-modave-border/80 bg-[#FFF9F5]/90 backdrop-blur-md">
      {/* Subtle Atelier Top Announcement */}
      <div className="bg-[#252124] px-4 py-1.5 text-center text-[11px] tracking-[0.18em] uppercase text-[#F7EFE7]">
        Complimentary Express Delivery on Orders Over ₹13,875 • Experience Live Virtual Try-On
      </div>

      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex items-center justify-center rounded-full p-2 text-modave-ink hover:bg-modave-cream lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Brand Logo */}
        <Link
          to="/"
          className="flex flex-col items-center lg:items-start"
          aria-label="MODAVÉ Home"
        >
          <span className="font-serif text-2xl font-semibold tracking-[0.26em] text-modave-ink sm:text-[26px]">
            MODAVÉ
          </span>
          <span className="hidden text-[9px] uppercase tracking-[0.34em] text-modave-rose sm:block">
            Atelier &amp; Virtual Studio
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                `text-[13px] font-medium tracking-[0.06em] transition-colors hover:text-modave-rose ${
                  isActive && item.to === "/"
                    ? "text-modave-rose"
                    : "text-modave-ink/85"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <Link
            to="/try-on"
            className="inline-flex items-center gap-1.5 rounded-full border border-modave-pink/60 bg-modave-cream px-3.5 py-1.5 text-[12px] font-semibold tracking-[0.06em] text-modave-ink transition hover:border-modave-rose hover:bg-modave-pink/20"
          >
            <Camera className="h-3.5 w-3.5 text-modave-rose" />
            Virtual Try-On
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search collection"
            className="rounded-full p-2 text-modave-ink/85 transition hover:bg-modave-cream hover:text-modave-rose"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <Link
            to={isAuthenticated ? "/profile" : "/login"}
            aria-label={isAuthenticated ? "Account Profile" : "Sign In"}
            className="inline-flex items-center gap-1.5 rounded-full p-2 text-modave-ink/85 transition hover:bg-modave-cream hover:text-modave-rose"
          >
            <User className="h-[18px] w-[18px]" />
            {isAuthenticated && user && (
              <span className="hidden max-w-[90px] truncate text-xs font-medium xl:inline">
                {user.full_name.split(" ")[0]}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative inline-flex items-center gap-1 rounded-full p-2 text-modave-ink/85 transition hover:bg-modave-cream hover:text-modave-rose"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            {cart.item_count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-modave-rose px-1 text-[10px] font-semibold text-white">
                {cart.item_count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-modave-border/70 bg-white/95 px-4 py-3">
          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto flex max-w-2xl items-center gap-2"
          >
            <Search className="h-4 w-4 text-modave-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search silk blouses, leather jackets, wide-leg denim, bags..."
              autoFocus
              className="w-full bg-transparent text-sm text-modave-ink placeholder:text-modave-muted focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-modave-ink px-4 py-1.5 text-xs font-medium tracking-wider text-white transition hover:bg-modave-rose"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="rounded-full p-1 text-modave-muted hover:text-modave-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-modave-ink/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col justify-between bg-[#FFF9F5] p-6 shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-modave-border pb-4">
                <span className="font-serif text-2xl font-semibold tracking-[0.22em]">
                  MODAVÉ
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="rounded-full p-1.5 text-modave-ink hover:bg-modave-cream"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSearchSubmit} className="mt-4 flex items-center rounded-full border border-modave-border bg-white px-3 py-2">
                <Search className="mr-2 h-4 w-4 text-modave-muted" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search pieces..."
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </form>

              <div className="mt-6 flex flex-col gap-1">
                {NAV_LINKS.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-base font-medium text-modave-ink transition hover:bg-modave-cream hover:text-modave-rose"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  to="/try-on"
                  onClick={() => setMobileOpen(false)}
                  className="mt-2 flex items-center gap-2 rounded-xl bg-modave-cream px-3 py-3 text-sm font-semibold text-modave-rose"
                >
                  <Sparkles className="h-4 w-4" />
                  Virtual Try-On Studio
                </Link>
              </div>
            </div>

            <div className="border-t border-modave-border pt-4">
              <Link
                to={isAuthenticated ? "/profile" : "/login"}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-full bg-modave-ink px-5 py-2.5 text-sm font-medium text-white"
              >
                <User className="h-4 w-4" />
                {isAuthenticated ? `My Profile (${user?.full_name.split(" ")[0]})` : "Sign In / Register"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
