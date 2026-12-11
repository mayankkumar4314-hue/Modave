import React, { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import api from "../services/api";
import OutfitCard from "../components/OutfitCard";

const STYLE_FILTERS = [
  "All",
  "Casual Everyday",
  "Smart Casual",
  "Office Wear",
  "Party Wear",
  "Streetwear",
  "Winter Collection",
];

export default function OutfitsPage() {
  const [activeStyle, setActiveStyle] = useState("All");
  const [outfits, setOutfits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = activeStyle !== "All" ? { style: activeStyle } : {};
    api
      .get("/api/outfits", { params })
      .then((res) => {
        if (active) setOutfits(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeStyle]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="rounded-3xl border border-modave-border bg-gradient-to-r from-[#F7EFE7] via-[#FFF9F5] to-[#E8A6B5]/20 p-8 sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-modave-rose">
          <Sparkles className="h-3.5 w-3.5" />
          Curated Outfit Builder
        </span>
        <h1 className="mt-3 font-serif text-4xl font-semibold text-modave-ink sm:text-5xl">
          Complete Styled Looks
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-modave-muted sm:text-base">
          Every MODAVÉ outfit pairs harmonious tops, tailored bottoms, and finishing accessories
          from our collection. Purchase the full ensemble with bundle savings or try the complete
          look on your live camera.
        </p>

        {/* Style Filters */}
        <div className="mt-6 flex flex-wrap gap-2">
          {STYLE_FILTERS.map((style) => {
            const active = activeStyle === style;
            return (
              <button
                key={style}
                type="button"
                onClick={() => setActiveStyle(style)}
                className={`rounded-full px-4 py-2 text-xs font-semibold tracking-wider transition ${
                  active
                    ? "bg-modave-ink text-white"
                    : "border border-modave-border bg-white text-modave-ink hover:border-modave-rose hover:text-modave-rose"
                }`}
              >
                {style}
              </button>
            );
          })}
        </div>
      </div>

      {/* Outfits Grid */}
      {loading ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="aspect-[3/4] animate-pulse rounded-3xl bg-modave-cream"
            />
          ))}
        </div>
      ) : outfits.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-modave-border bg-white p-12 text-center">
          <p className="font-serif text-2xl font-semibold text-modave-ink">
            No outfits in this style category yet
          </p>
          <button
            type="button"
            onClick={() => setActiveStyle("All")}
            className="mt-4 rounded-full bg-modave-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-white"
          >
            Show All Outfits
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {outfits.map((outfit) => (
            <OutfitCard key={outfit.id} outfit={outfit} />
          ))}
        </div>
      )}
    </div>
  );
}
