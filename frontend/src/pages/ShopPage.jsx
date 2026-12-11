import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import api, { USD_TO_INR_RATE } from "../services/api";
import ProductCard from "../components/ProductCard";

const CATEGORY_TABS = [
  { slug: "all", label: "All Pieces" },
  { slug: "women", label: "Women" },
  { slug: "men", label: "Men" },
  { slug: "kids", label: "Kids" },
  { slug: "accessories", label: "Accessories" },
];

const PRICE_PRESETS = [
  { id: "all", label: "All Prices", min: undefined, max: undefined },
  { id: "under5000", label: "Under ₹5,000", min: 0, max: 5000 / USD_TO_INR_RATE },
  { id: "5000to15000", label: "₹5,000 – ₹15,000", min: 5000 / USD_TO_INR_RATE, max: 15000 / USD_TO_INR_RATE },
  { id: "over15000", label: "₹15,000+", min: 15000 / USD_TO_INR_RATE, max: undefined },
];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategory = searchParams.get("category") || "all";
  const initialSearch = searchParams.get("search") || "";

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [pricePreset, setPricePreset] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [inStockOnly, setInStockOnly] = useState(false);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setSearchInput(searchParams.get("search") || "");
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const preset = PRICE_PRESETS.find((p) => p.id === pricePreset) || PRICE_PRESETS[0];
    const params = {
      sort: sortBy,
    };
    if (activeCategory !== "all") params.category = activeCategory;
    if (searchInput.trim()) params.search = searchInput.trim();
    if (preset.min !== undefined) params.min_price = preset.min;
    if (preset.max !== undefined) params.max_price = preset.max;
    if (inStockOnly) params.in_stock = true;

    api
      .get("/api/products", { params })
      .then((res) => {
        if (active) setProducts(res.data);
      })
      .catch(() => {
        if (active) setError("Unable to load the collection right now. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeCategory, searchInput, pricePreset, sortBy, inStockOnly]);

  const setCategory = (slug) => {
    const next = new URLSearchParams(searchParams);
    if (slug === "all") next.delete("category");
    else next.set("category", slug);
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (searchInput.trim()) next.set("search", searchInput.trim());
    else next.delete("search");
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput("");
    setPricePreset("all");
    setSortBy("featured");
    setInStockOnly(false);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-modave-border pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-modave-rose">
          MODAVÉ Catalogue
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-modave-ink sm:text-5xl">
          {CATEGORY_TABS.find((t) => t.slug === activeCategory)?.label || "The Collection"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-modave-muted">
          Explore garments crafted in silk, organic cotton, and tailored wool. Click{" "}
          <span className="font-semibold text-modave-ink">Try Now</span> on any piece to preview
          it on your live camera.
        </p>

        {/* Category Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {CATEGORY_TABS.map((tab) => {
            const isActive = activeCategory === tab.slug;
            return (
              <button
                key={tab.slug}
                type="button"
                onClick={() => setCategory(tab.slug)}
                className={`rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition ${
                  isActive
                    ? "bg-modave-ink text-white"
                    : "border border-modave-border bg-white text-modave-ink hover:border-modave-rose hover:text-modave-rose"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-modave-border bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-modave-muted" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by garment, fabric, or style..."
            className="w-full rounded-full border border-modave-border bg-[#FFF9F5] py-2 pl-10 pr-9 text-sm text-modave-ink placeholder:text-modave-muted focus:border-modave-rose focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-modave-muted hover:text-modave-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-modave-muted">
            <SlidersHorizontal className="h-3.5 w-3.5 text-modave-rose" />
            <span>Price:</span>
          </div>
          <select
            value={pricePreset}
            onChange={(e) => setPricePreset(e.target.value)}
            aria-label="Filter by price"
            className="rounded-full border border-modave-border bg-[#FFF9F5] px-3.5 py-2 text-xs font-medium text-modave-ink focus:border-modave-rose focus:outline-none"
          >
            {PRICE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
            className="rounded-full border border-modave-border bg-[#FFF9F5] px-3.5 py-2 text-xs font-medium text-modave-ink focus:border-modave-rose focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Arrivals</option>
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-modave-border bg-[#FFF9F5] px-3.5 py-2 text-xs font-medium text-modave-ink">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#B76E79]"
            />
            In Stock Only
          </label>
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-5 flex items-center justify-between text-xs text-modave-muted">
        <span>
          Showing <strong className="text-modave-ink">{products.length}</strong> curated piece
          {products.length === 1 ? "" : "s"}
        </span>
        {(activeCategory !== "all" || searchInput || pricePreset !== "all" || inStockOnly) && (
          <button
            type="button"
            onClick={resetFilters}
            className="font-semibold text-modave-rose hover:underline"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Product Grid */}
      {error ? (
        <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-800">
          {error}
        </div>
      ) : loading ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="aspect-[3/4] animate-pulse rounded-2xl bg-modave-cream"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-modave-border bg-white p-12 text-center">
          <p className="font-serif text-2xl font-semibold text-modave-ink">
            No matching pieces found
          </p>
          <p className="mt-2 text-sm text-modave-muted">
            Try clearing your search or broadening your price filter.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-full bg-modave-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-modave-rose"
          >
            View All Pieces
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
