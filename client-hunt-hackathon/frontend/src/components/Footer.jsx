import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Instagram, Mail, MapPin, Phone, X } from "lucide-react";

const INFO_CONTENT = {
  support: {
    title: "Customer Support",
    body: "Our Client Concierge is available Monday–Saturday, 9:00 AM to 8:00 PM EST for sizing advice, Virtual Try-On assistance, and Cash-on-Delivery order tracking. Reach us at concierge@modave.studio or +1 (212) 555-0194.",
  },
  privacy: {
    title: "Privacy Policy & Camera Ethics",
    body: "MODAVÉ processes your live Virtual Try-On camera feed exclusively inside your browser. Video frames are never uploaded, recorded, or stored on our servers. Captures are saved only to your own device when you explicitly click Capture Photo.",
  },
  terms: {
    title: "Terms & Conditions",
    body: "All orders placed on MODAVÉ are confirmed upon stock verification and delivered via Cash on Delivery with complimentary returns within 14 days of receipt for unworn garments with original atelier tags.",
  },
};

export default function Footer() {
  const [modalKey, setModalKey] = useState(null);

  return (
    <footer className="border-t border-modave-border bg-[#F7EFE7] text-modave-ink">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <Link to="/" className="font-serif text-3xl font-semibold tracking-[0.24em]">
              MODAVÉ
            </Link>
            <p className="mt-2 text-xs font-medium uppercase tracking-[0.2em] text-modave-rose">
              Wear Your Style. Define Your Identity.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-modave-muted">
              A contemporary luxury fashion house pairing timeless editorial silhouettes with
              interactive Virtual Try-On and curated complete looks.
            </p>
          </div>

          {/* Shop Links */}
          <div>
            <h4 className="font-serif text-lg font-semibold tracking-wide">Collections</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-modave-muted">
              <li>
                <Link to="/shop?category=women" className="hover:text-modave-rose">
                  Women&apos;s Edit
                </Link>
              </li>
              <li>
                <Link to="/shop?category=men" className="hover:text-modave-rose">
                  Men&apos;s Tailoring &amp; Street
                </Link>
              </li>
              <li>
                <Link to="/shop?category=kids" className="hover:text-modave-rose">
                  Kids Atelier
                </Link>
              </li>
              <li>
                <Link to="/shop?category=accessories" className="hover:text-modave-rose">
                  Bags &amp; Accessories
                </Link>
              </li>
              <li>
                <Link to="/outfits" className="hover:text-modave-rose">
                  Curated Outfit Looks
                </Link>
              </li>
              <li>
                <Link to="/try-on" className="hover:text-modave-rose">
                  Virtual Try-On Studio
                </Link>
              </li>
            </ul>
          </div>

          {/* Client Services */}
          <div>
            <h4 className="font-serif text-lg font-semibold tracking-wide">Client Care</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-modave-muted">
              <li>
                <button
                  type="button"
                  onClick={() => setModalKey("support")}
                  className="hover:text-modave-rose"
                >
                  Customer Support
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setModalKey("privacy")}
                  className="hover:text-modave-rose"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setModalKey("terms")}
                  className="hover:text-modave-rose"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <Link to="/profile" className="hover:text-modave-rose">
                  Order History &amp; Tracking
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div>
            <h4 className="font-serif text-lg font-semibold tracking-wide">Contact Atelier</h4>
            <ul className="mt-4 space-y-3 text-sm text-modave-muted">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-modave-rose" />
                <span>412 Rosemont Avenue, SoHo, New York, NY 10012</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-modave-rose" />
                <a href="mailto:concierge@modave.studio" className="hover:text-modave-rose">
                  concierge@modave.studio
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-modave-rose" />
                <span>+1 (212) 555-0194</span>
              </li>
            </ul>

            <div className="mt-5 flex items-center gap-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="MODAVÉ Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-modave-border bg-white text-modave-ink transition hover:border-modave-rose hover:text-modave-rose"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => setModalKey("support")}
                className="rounded-full border border-modave-border bg-white px-4 py-1.5 text-xs font-medium text-modave-ink transition hover:border-modave-rose hover:text-modave-rose"
              >
                Concierge Desk
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-modave-border/80 pt-6 text-xs text-modave-muted sm:flex-row">
          <p>&copy; {new Date().getFullYear()} MODAVÉ Fashion Atelier. All rights reserved.</p>
          <p>Luxury Pink &amp; Cream Edition • Virtual Try-On Enabled</p>
        </div>
      </div>

      {/* Info Modal */}
      {modalKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-modave-ink/45 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-modave-border bg-[#FFF9F5] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setModalKey(null)}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-full p-1.5 text-modave-muted hover:bg-modave-cream hover:text-modave-ink"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="font-serif text-2xl font-semibold text-modave-ink">
              {INFO_CONTENT[modalKey].title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-modave-muted">
              {INFO_CONTENT[modalKey].body}
            </p>
            <button
              type="button"
              onClick={() => setModalKey(null)}
              className="mt-6 w-full rounded-full bg-modave-ink py-2.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-modave-rose"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </footer>
  );
}
