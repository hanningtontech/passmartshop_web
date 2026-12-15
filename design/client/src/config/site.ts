/**
 * Canonical base URL for the site (SEO: canonical links, Open Graph, JSON-LD).
 * Set VITE_SITE_URL in .env for production (e.g. https://passmartshop.com).
 */
export const SITE_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env?.VITE_SITE_URL &&
    String(import.meta.env.VITE_SITE_URL).trim()) ||
  (typeof window !== "undefined" ? window.location.origin : "https://passmartshop.com");

/** Default Open Graph / Twitter share image (1200×630). */
export const DEFAULT_OG_IMAGE = `${SITE_URL.replace(/\/$/, "")}/og-default.jpg`;

/** Physical storefront — KG Shopping Mall, Kariokor (Nairobi). */
export const STORE_ADDRESS = {
  streetAddress: "KG Shopping Mall, Opposite Mwariro Market",
  addressLocality: "Kariokor",
  addressRegion: "Nairobi",
  addressCountry: "KE",
  /** One-line display for UI */
  display:
    "KG Shopping Mall, Opposite Mwariro Market, Kariokor, Nairobi",
} as const;

export const STORE_PHONE = "0740730781";
export const STORE_PHONE_E164 = "+254740730781";
export const STORE_EMAIL = "support@passmartshop.com";
