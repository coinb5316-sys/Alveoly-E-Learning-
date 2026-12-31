// src/components/AdSlot.jsx
// Reusable ad container — supports Google AdSense, direct banner images,
// or affiliate links. Falls back to nothing if not configured.
import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, X } from "lucide-react";

/* ============================================================
   CONFIG — set your ad IDs / banner URLs here, or better:
   put them in .env so you can change them without rebuilding.

   .env:
     VITE_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
     VITE_AD_SLOT_TOP=1234567890
     VITE_AD_SLOT_INLINE=1234567891
     VITE_AD_SLOT_SIDEBAR=1234567892
   ============================================================ */

const ADSENSE_CLIENT = import.meta.env.VITE_ADSENSE_CLIENT || "";

/* ============================================================
   COMPONENT
============================================================ */

/**
 * Props:
 *  - type:        "adsense" | "banner" | "affiliate" | "house"
 *  - slot:        AdSense slot id (only for type="adsense")
 *  - imageUrl:    banner image URL (only for type="banner")
 *  - linkUrl:     click-through URL (banner / affiliate / house)
 *  - title, text: house-ad copy (type="house")
 *  - size:        "leaderboard" | "rectangle" | "sidebar" | "inline"
 *  - label:       optional small label like "Sponsored" or "Ad"
 *  - className:   extra classes
 *  - closable:    show a small close button (visitor can dismiss)
 */
const AdSlot = ({
  type = "adsense",
  slot,
  imageUrl,
  linkUrl,
  title,
  text,
  size = "inline",
  label = "Sponsored",
  className = "",
  closable = false,
}) => {
  const [closed, setClosed] = useState(false);
  const adsRef = useRef(null);
  const pushed = useRef(false);

  /* ---------- AdSense: load script once + push ---------- */
  useEffect(() => {
    if (type !== "adsense" || !ADSENSE_CLIENT || closed) return;
    if (pushed.current) return;

    // Load the AdSense script once
    if (!document.querySelector('script[data-alias-adsense="true"]')) {
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
      s.crossOrigin = "anonymous";
      s.setAttribute("data-alias-adsense", "true");
      document.head.appendChild(s);
    }

    // Push the ad
    try {
      // eslint-disable-next-line no-undef
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch (err) {
      console.warn("AdSense push error:", err);
    }
  }, [type, closed]);

  if (closed) return null;

  const sizeClasses = {
    leaderboard: "w-full min-h-[90px]",
    rectangle: "w-full min-h-[250px]",
    inline: "w-full min-h-[100px]",
    sidebar: "w-full min-h-[300px]",
  };

  /* ---------- render ---------- */

  return (
    <div
      className={`relative ${sizeClasses[size] || sizeClasses.inline} ${className}`}
    >
      {/* tiny label */}
      <span className="absolute -top-2.5 left-3 text-[9px] font-semibold uppercase tracking-wider text-gray-400 bg-white dark:bg-gray-900 px-1.5 z-10">
        {label}
      </span>

      {/* close button (optional) */}
      {closable && (
        <button
          onClick={() => setClosed(true)}
          aria-label="Dismiss ad"
          className="absolute -top-2.5 -right-1 w-5 h-5 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-400 hover:text-gray-600 z-10"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      )}

      {/* ---------------- AdSense ---------------- */}
      {type === "adsense" && ADSENSE_CLIENT && (
        <div className="w-full h-full flex items-center justify-center bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-dashed border-gray-200 dark:border-gray-700">
          <ins
            ref={adsRef}
            className="adsbygoogle"
            style={{ display: "block", width: "100%" }}
            data-ad-client={ADSENSE_CLIENT}
            data-ad-slot={slot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      )}

      {/* ---------------- Banner image ---------------- */}
      {type === "banner" && imageUrl && (
        <a
          href={linkUrl || "#"}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="block w-full h-full rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 hover:border-blue-400 transition-colors"
        >
          <img
            src={imageUrl}
            alt={title || "Advertisement"}
            className="w-full h-full object-cover"
          />
        </a>
      )}

      {/* ---------------- Affiliate ---------------- */}
      {type === "affiliate" && (
        <a
          href={linkUrl || "#"}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="flex items-start gap-3 w-full h-full p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-blue-400 hover:shadow-sm transition-all group"
        >
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {title || "Recommended resource"}
            </p>
            {text && (
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-relaxed line-clamp-2">
                {text}
              </p>
            )}
          </div>
          <ExternalLink className="h-3.5 w-3.5 text-gray-400 flex-shrink-0 mt-1 group-hover:text-blue-500 transition-colors" />
        </a>
      )}

      {/* ---------------- House ad (own promo) ---------------- */}
      {type === "house" && (
        <a
          href={linkUrl || "#"}
          className="block w-full h-full p-4 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 text-white hover:shadow-lg transition-all"
        >
          <p className="text-[13px] font-semibold">{title}</p>
          {text && (
            <p className="text-[11px] text-white/80 mt-1 leading-relaxed">
              {text}
            </p>
          )}
        </a>
      )}

      {/* ---------------- Fallback (not configured) ---------------- */}
      {type === "adsense" && !ADSENSE_CLIENT && (
        <div className="w-full h-full flex items-center justify-center bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-dashed border-gray-200 dark:border-gray-700">
          <p className="text-[11px] text-gray-400">Ad space</p>
        </div>
      )}
    </div>
  );
};

export default AdSlot;