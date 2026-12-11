import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  Check,
  Layers,
  Sparkles,
  Wand2,
} from "lucide-react";
import api, { resolveMediaUrl } from "../services/api";
import ProductCard from "../components/ProductCard";
import OutfitCard from "../components/OutfitCard";

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [trending, setTrending] = useState([]);
  const [featuredOutfits, setFeaturedOutfits] = useState([]);
  const [videoFailed, setVideoFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/api/categories"),
      api.get("/api/products", { params: { trending: true } }),
      api.get("/api/outfits", { params: { featured: true } }),
    ])
      .then(([catRes, prodRes, outfitRes]) => {
        if (!active) return;
        setCategories(catRes.data);
        setTrending(prodRes.data.slice(0, 8));
        setFeaturedOutfits(outfitRes.data.slice(0, 3));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* HERO SECTION WITH FASHION-WALK VIDEO */}
      <section className="relative h-[82vh] min-h-[540px] max-h-[860px] w-full overflow-hidden bg-[#252124]">
        {!videoFailed ? (
          <video
            src={resolveMediaUrl("/media/video/fasionwalk.mp4")}
            autoPlay
            muted
            loop
            playsInline
            onError={() => setVideoFailed(true)}
            className="h-full w-full object-cover object-center opacity-80"
          />
        ) : (
          <img
            src={resolveMediaUrl("/media/images/ac30d75310b6cd28927b140dc882b00e.jpg")}
            alt="MODAVÉ Editorial Runway"
            className="h-full w-full object-cover object-center opacity-75"
          />
        )}

        {/* Luxury Atmospheric Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#252124]/80 via-[#252124]/45 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#252124]/70 via-transparent to-[#252124]/25" />

        <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-center px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="max-w-2xl"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E8A6B5]/50 bg-[#252124]/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#E8A6B5] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Atelier Runway &amp; Virtual Studio
            </span>

            <h1 className="mt-5 font-serif text-5xl font-semibold tracking-[0.18em] text-white sm:text-7xl">
              MODAVÉ
            </h1>
            <p className="mt-3 font-serif text-2xl italic text-[#F7EFE7] sm:text-3xl">
              &ldquo;Wear Your Style. Define Your Identity.&rdquo;
            </p>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#F7EFE7]/85 sm:text-base">
              Discover your style. Experience fashion differently—curated luxury pieces paired with
              live camera Virtual Try-On and complete styled looks.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-[#E8A6B5] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#252124] shadow-lg transition hover:bg-white"
              >
                Explore Collection
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/outfits"
                className="inline-flex items-center gap-2 rounded-full border border-[#F7EFE7]/70 bg-[#252124]/45 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm transition hover:border-[#E8A6B5] hover:bg-[#B76E79]"
              >
                Discover Outfits
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FEATURED CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-modave-rose">
              Curated Departments
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-modave-ink sm:text-4xl">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-modave-ink transition hover:text-modave-rose"
          >
            View All Pieces <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-modave-border bg-modave-cream shadow-card"
            >
              <img
                src={resolveMediaUrl(cat.image_url)}
                alt={cat.name}
                className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#252124]/80 via-[#252124]/15 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E8A6B5]">
                  {cat.product_count} Pieces
                </p>
                <div className="mt-1 flex items-center justify-between">
                  <h3 className="font-serif text-2xl font-semibold">{cat.name}</h3>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-xs transition group-hover:bg-[#E8A6B5] group-hover:text-[#252124]">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* TRENDING PRODUCTS */}
      <section className="border-y border-modave-border/70 bg-modave-cream/45 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-modave-rose">
                Most Coveted This Season
              </p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-modave-ink sm:text-4xl">
                Trending Pieces
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-modave-ink transition hover:text-modave-rose"
            >
              Explore Full Catalogue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="aspect-[3/4] animate-pulse rounded-2xl bg-modave-cream"
                />
              ))}
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {trending.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FEATURED OUTFIT COLLECTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-modave-rose">
              Styled by MODAVÉ Atelier
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-modave-ink sm:text-4xl">
              Curated Outfit Collections
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-modave-muted">
              Never guess what matches again. Shop complete harmonised looks—enjoy automatic
              bundle savings or preview the entire outfit virtually before purchasing.
            </p>
          </div>
          <Link
            to="/outfits"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-modave-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-modave-rose"
          >
            Explore Complete Looks
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featuredOutfits.map((outfit) => (
            <OutfitCard key={outfit.id} outfit={outfit} />
          ))}
        </div>
      </section>

      {/* VIRTUAL TRY-ON PROMOTION */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-modave-pink/50 bg-gradient-to-br from-[#F7EFE7] via-[#FFF9F5] to-[#E8A6B5]/25 shadow-atelier">
          <div className="grid items-center gap-8 p-8 sm:p-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-modave-rose shadow-xs">
                <Camera className="h-3.5 w-3.5" />
                MODAVÉ Virtual Mirror
              </span>
              <h2 className="mt-4 font-serif text-3xl font-semibold text-modave-ink sm:text-5xl">
                Try Every Silhouette Live Before You Order
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-modave-muted sm:text-base">
                Hesitant about how a blazer, striped knit, or complete curated outfit complements
                your proportions? Launch our camera-powered Virtual Try-On studio directly in your
                browser—layer pieces, fine-tune alignment, switch looks instantly, and capture your
                favourite look.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-modave-border/80 bg-white/85 p-3.5">
                  <Wand2 className="h-4 w-4 text-modave-rose" />
                  <p className="mt-2 text-xs font-semibold text-modave-ink">Smart Alignment</p>
                  <p className="mt-0.5 text-[11px] text-modave-muted">
                    Pose-assisted placement with drag, zoom &amp; tilt controls.
                  </p>
                </div>
                <div className="rounded-2xl border border-modave-border/80 bg-white/85 p-3.5">
                  <Layers className="h-4 w-4 text-modave-rose" />
                  <p className="mt-2 text-xs font-semibold text-modave-ink">Multi-Piece Layering</p>
                  <p className="mt-0.5 text-[11px] text-modave-muted">
                    Preview tops, bottoms, and bags together as one outfit.
                  </p>
                </div>
                <div className="rounded-2xl border border-modave-border/80 bg-white/85 p-3.5">
                  <Check className="h-4 w-4 text-modave-rose" />
                  <p className="mt-2 text-xs font-semibold text-modave-ink">Private &amp; Local</p>
                  <p className="mt-0.5 text-[11px] text-modave-muted">
                    Camera feed stays 100% on your device; capture anytime.
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/try-on"
                  className="inline-flex items-center gap-2 rounded-full bg-modave-rose px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white shadow-md transition hover:bg-modave-ink"
                >
                  <Camera className="h-4 w-4" />
                  Try It Yourself
                </Link>
                <Link
                  to="/outfits"
                  className="inline-flex items-center gap-2 rounded-full border border-modave-ink/25 bg-white px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-modave-ink transition hover:border-modave-rose hover:text-modave-rose"
                >
                  Browse Outfits to Try
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-white bg-white p-2 shadow-card">
                <img
                  src={resolveMediaUrl("/media/images/84a15f3e93a3bb3eba313c703c1d356b.jpg")}
                  alt="Curated Bow Outfit Preview"
                  className="aspect-[3/4] w-full rounded-xl object-cover"
                />
              </div>
              <div className="mt-6 overflow-hidden rounded-2xl border border-white bg-white p-2 shadow-card">
                <img
                  src={resolveMediaUrl("/media/images/58f923e31ce3ecad2d6d544a7244331f.jpg")}
                  alt="Moto Jacket Look"
                  className="aspect-[3/4] w-full rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
