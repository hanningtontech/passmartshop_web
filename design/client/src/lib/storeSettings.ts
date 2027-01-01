/**
 * Everything the owner can change without touching code.
 * Saved in Firestore: `settings/shop` (this file's StoreSettings) and `settings/ads` ({ items: Ad[] }).
 * What is missing there falls back to the values below.
 */

export type Device = "all" | "phone" | "computer";
export type Tone = "orange" | "sunset" | "dark" | "cream" | "white" | "green" | "blue" | "red";

export const TONES: Record<Tone, { label: string; background: string; text: string; soft: string; button: string; buttonText: string; dark: boolean }> = {
  orange: { label: "Passmart orange", background: "linear-gradient(120deg,#f97316 0%,#ea580c 100%)", text: "#ffffff", soft: "rgba(255,255,255,.88)", button: "#ffffff", buttonText: "#c2410c", dark: true },
  sunset: { label: "Sunset", background: "linear-gradient(120deg,#fb923c 0%,#ea580c 55%,#9a3412 100%)", text: "#ffffff", soft: "rgba(255,255,255,.88)", button: "#ffffff", buttonText: "#9a3412", dark: true },
  dark: { label: "Night", background: "linear-gradient(120deg,#1c1917 0%,#292524 100%)", text: "#ffffff", soft: "rgba(255,255,255,.75)", button: "#f97316", buttonText: "#ffffff", dark: true },
  cream: { label: "Cream", background: "linear-gradient(120deg,#fff7ed 0%,#ffedd5 100%)", text: "#431407", soft: "#7c2d12", button: "#ea580c", buttonText: "#ffffff", dark: false },
  white: { label: "White", background: "#ffffff", text: "#1c1917", soft: "#57534e", button: "#ea580c", buttonText: "#ffffff", dark: false },
  green: { label: "Green", background: "linear-gradient(120deg,#15803d 0%,#14532d 100%)", text: "#ffffff", soft: "rgba(255,255,255,.85)", button: "#ffffff", buttonText: "#14532d", dark: true },
  blue: { label: "Blue", background: "linear-gradient(120deg,#1d4ed8 0%,#1e3a8a 100%)", text: "#ffffff", soft: "rgba(255,255,255,.85)", button: "#ffffff", buttonText: "#1e3a8a", dark: true },
  red: { label: "Red", background: "linear-gradient(120deg,#dc2626 0%,#7f1d1d 100%)", text: "#ffffff", soft: "rgba(255,255,255,.88)", button: "#ffffff", buttonText: "#991b1b", dark: true },
};

export type Slide = {
  id: string;
  on: boolean;
  kind: "product" | "picture";
  label: string;
  title: string;
  text: string;
  cta: string;
  link: string;
  productId: string;
  image: string;
  phoneImage: string;
  tone: Tone;
  start: string;
  end: string;
};

export type SectionType =
  | "categories" | "flash" | "bestsellers" | "newest" | "offers" | "featured"
  | "category" | "picked" | "categoryRows" | "recent" | "trust" | "whatsapp";

export type HomeSection = {
  id: string;
  type: SectionType;
  on: boolean;
  title: string;
  categoryId: string;
  productIds: string[];
  limit: number;
  layout: "row" | "grid";
  device: Device;
};

export const SECTION_LABELS: Record<SectionType, string> = {
  categories: "Category buttons",
  flash: "Flash sale with countdown",
  bestsellers: "Best sellers",
  newest: "New arrivals",
  offers: "Biggest discounts",
  featured: "Featured products",
  category: "One category",
  picked: "Products I choose",
  categoryRows: "A row for each big category",
  recent: "Recently viewed by this customer",
  trust: "Why shop with us",
  whatsapp: "WhatsApp banner",
};

export type Point = { title: string; text: string };

export type StoreSettings = {
  shop: {
    name: string;
    tagline: string;
    phone: string;
    whatsapp: string;
    email: string;
    address: string;
    hours: string;
    about: string;
    tiktok: string;
    facebook: string;
    instagram: string;
  };
  delivery: {
    freeAreas: string[];
    outsideFee: number;
    insideText: string;
    outsideText: string;
    returnsText: string;
    paymentText: string;
    mpesaNumber: string;
    mpesaName: string;
  };
  header: {
    messages: string[];
    searches: string[];
    showCategoryBar: boolean;
    showSignup: boolean;
    whatsappButton: boolean;
  };
  hero: { on: boolean; auto: boolean; seconds: number; slides: Slide[]; sideOn: boolean };
  home: { sections: HomeSection[] };
  flash: { on: boolean; title: string; text: string; end: string };
  listing: {
    phoneColumns: 1 | 2;
    computerColumns: 3 | 4 | 5;
    perPage: number;
    sort: string;
    imageFit: "cover" | "contain";
    cardButton: "button" | "icon" | "none";
    showStock: boolean;
    showBadges: boolean;
    showRating: boolean;
    hideOutOfStock: boolean;
    pinned: string[];
  };
  product: {
    details: "tabs" | "open";
    buyNow: boolean;
    whatsapp: boolean;
    stickyBar: boolean;
    showSku: boolean;
    showStockCount: boolean;
    showShare: boolean;
    reviews: boolean;
    related: boolean;
    relatedTitle: string;
    points: Point[];
    whatsappMessage: string;
  };
  trust: Point[];
  posting: {
    template: string;
    hashtags: string;
    showPrice: boolean;
    showPhone: boolean;
    showAddress: boolean;
    showLink: boolean;
    defaultSize: string;
    defaultDesign: string;
  };
  credit: { on: boolean; title: string; text: string; button: string; link: string };
};

export const DEFAULT_SETTINGS: StoreSettings = {
  shop: {
    name: "Passmartshop",
    tagline: "Home goods and electronics, delivered",
    phone: "0740730781",
    whatsapp: "254740730781",
    email: "support@passmartshop.com",
    address: "KG Shopping Mall, Opposite Mwariro Market, Kariokor, Nairobi",
    hours: "Mon–Sat 8am–8pm",
    about: "Home goods, furniture and electronics at fair prices. Order online or visit us in Kariokor, Nairobi.",
    tiktok: "https://www.tiktok.com/@elima.holdings",
    facebook: "",
    instagram: "",
  },
  delivery: {
    freeAreas: ["Nairobi", "Thika"],
    outsideFee: 200,
    insideText: "Free delivery in Nairobi and Thika, 1–2 days",
    outsideText: "Rest of Kenya from KSh 200, 2–5 days",
    returnsText: "Returns within 7–30 days, depending on the product",
    paymentText: "M-Pesa or cash on delivery",
    mpesaNumber: "0740730781",
    mpesaName: "Passmartshop",
  },
  header: {
    messages: ["Free delivery in Nairobi & Thika", "Pay with M-Pesa or cash on delivery", "We deliver all over Kenya"],
    searches: ["Mattress", "TV stand", "Woofer", "Office chair", "Cookware", "Wardrobe"],
    showCategoryBar: true,
    showSignup: false,
    whatsappButton: true,
  },
  hero: { on: true, auto: true, seconds: 6, slides: [], sideOn: true },
  home: {
    sections: [
      section("categories", "Shop by category"),
      section("flash", "Flash sale", { limit: 10 }),
      section("bestsellers", "Best sellers", { layout: "grid", limit: 10 }),
      section("trust", "Why shop with us"),
      section("newest", "New arrivals", { limit: 12 }),
      section("categoryRows", "", { limit: 10 }),
      section("recent", "Recently viewed", { limit: 10 }),
      section("whatsapp", "Need help choosing?"),
    ],
  },
  flash: { on: true, title: "Flash sale", text: "Limited time deals", end: "2027-01-31T23:59" },
  listing: {
    phoneColumns: 2,
    computerColumns: 4,
    perPage: 24,
    sort: "recommended",
    imageFit: "cover",
    cardButton: "button",
    showStock: true,
    showBadges: true,
    showRating: true,
    hideOutOfStock: false,
    pinned: [],
  },
  product: {
    details: "open",
    buyNow: true,
    whatsapp: true,
    stickyBar: true,
    showSku: false,
    showStockCount: true,
    showShare: true,
    reviews: true,
    related: true,
    relatedTitle: "You may also like",
    points: [
      { title: "Delivery", text: "Nairobi & Thika free, 1–2 days. Elsewhere from KSh 200, 2–5 days" },
      { title: "Payment", text: "M-Pesa or cash on delivery" },
      { title: "Returns", text: "Within 7–30 days, depending on the product" },
      { title: "Visit us", text: "KG Shopping Mall, Kariokor" },
    ],
    whatsappMessage: "Hello Passmartshop, I would like to order:\n{product}\nPrice: {price}\nQuantity: {quantity}\n{link}",
  },
  trust: [
    { title: "Free delivery", text: "Nairobi and Thika, 1–2 days" },
    { title: "Pay your way", text: "M-Pesa or cash on delivery" },
    { title: "Real shop", text: "Visit us in Kariokor, Nairobi" },
    { title: "Easy returns", text: "Within 7–30 days, depending on the product" },
  ],
  posting: {
    template: "{product}\n\n{price}\n{text}\n\n{delivery}\nOrder: {phone}\n{address}\n{link}\n\n{hashtags}",
    hashtags: "#Passmartshop #NairobiShopping #KenyaDeals #HomeKenya",
    showPrice: true,
    showPhone: true,
    showAddress: true,
    showLink: true,
    defaultSize: "square",
    defaultDesign: "bold",
  },
  credit: {
    on: true,
    title: "Website by TechantMedia",
    text: "Online shops, websites and apps, built in Kenya.",
    button: "Get one like this",
    link: "https://techantmedia.com/development",
  },
};

export function section(type: SectionType, title: string, extra: Partial<HomeSection> = {}): HomeSection {
  return { id: type, type, on: true, title, categoryId: "", productIds: [], limit: 10, layout: "row", device: "all", ...extra };
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function blankSlide(): Slide {
  return { id: newId(), on: true, kind: "product", label: "", title: "", text: "", cta: "Shop now", link: "", productId: "", image: "", phoneImage: "", tone: "orange", start: "", end: "" };
}

/** Saved values over the defaults; lists are taken whole, unknown types are ignored. */
function merge<T>(base: T, saved: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(saved) ? saved : base) as T;
  if (base && typeof base === "object") {
    const src = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(base as Record<string, unknown>)) out[key] = key in src ? merge(value, src[key]) : value;
    return out as T;
  }
  return (saved !== undefined && saved !== null && typeof saved === typeof base ? saved : base) as T;
}

export function cleanSettings(saved: unknown): StoreSettings {
  const out = merge(DEFAULT_SETTINGS, saved);
  out.home.sections = out.home.sections
    .filter((s) => s && s.type in SECTION_LABELS)
    .map((s) => ({ ...section(s.type, ""), ...s }));
  out.hero.slides = out.hero.slides.map((s) => ({ ...blankSlide(), ...s, tone: s.tone in TONES ? s.tone : "orange" }));
  return out;
}

/* ------------------------------------------------------------------ Ads */

export type AdKind = "message" | "picture" | "product" | "row";

export const AD_KINDS: Record<AdKind, { label: string; help: string }> = {
  message: { label: "Message", help: "A coloured banner with your words and a button" },
  picture: { label: "Picture", help: "Your own poster, with a separate one for phones" },
  product: { label: "Product", help: "One product with its photo and live price" },
  row: { label: "Product row", help: "Several products next to each other" },
};

export const AD_SPOTS = {
  top: { label: "Thin line at the very top", page: "Every page" },
  before_footer: { label: "Above the footer", page: "Every page" },
  popup: { label: "Pop-up card, once per visit", page: "Every page" },
  home_top: { label: "Under the main banner", page: "Homepage" },
  home_middle: { label: "In the middle", page: "Homepage" },
  home_bottom: { label: "Near the end", page: "Homepage" },
  shop_top: { label: "Above the products", page: "Shop and categories" },
  shop_grid: { label: "Between the products", page: "Shop and categories" },
  product_buy: { label: "Under the buy buttons", page: "Product pages" },
  product_end: { label: "After the details", page: "Product pages" },
  cart: { label: "Under the cart items", page: "Cart and thank-you" },
  thanks: { label: "After an order is placed", page: "Cart and thank-you" },
} as const;

export type AdSpot = keyof typeof AD_SPOTS;

export type Ad = {
  id: string;
  name: string;
  on: boolean;
  kind: AdKind;
  spots: AdSpot[];
  device: Device;
  start: string;
  end: string;
  days: number[];
  categoryIds: string[];
  tone: Tone;
  label: string;
  title: string;
  text: string;
  cta: string;
  link: string;
  image: string;
  phoneImage: string;
  productId: string;
  source: "flash" | "newest" | "bestsellers" | "offers" | "category" | "picked";
  sourceCategory: string;
  productIds: string[];
  countdown: boolean;
};

export function blankAd(kind: AdKind = "message"): Ad {
  return {
    id: newId(), name: "", on: true, kind, spots: ["home_middle"], device: "all", start: "", end: "", days: [], categoryIds: [],
    tone: "orange", label: "", title: "", text: "", cta: "Shop now", link: "/shop", image: "", phoneImage: "",
    productId: "", source: "offers", sourceCategory: "", productIds: [], countdown: false,
  };
}

export const DEFAULT_ADS: Ad[] = [
  { ...blankAd("message"), id: "start-delivery", name: "Free delivery", spots: ["home_middle"], tone: "dark", label: "Nairobi & Thika", title: "We bring it to your door, free", text: "Order today and pay with M-Pesa or cash when it arrives.", cta: "Start shopping", link: "/shop" },
  { ...blankAd("row"), id: "start-offers", name: "Offers in the cart", spots: ["cart"], title: "Add one more deal", source: "flash" },
  { ...blankAd("message"), id: "start-help", name: "Help between products", spots: ["shop_grid"], tone: "cream", label: "Can't find it?", title: "Ask us on WhatsApp", text: "Send a photo or a name and we will look for it.", cta: "Chat with us", link: "whatsapp" },
];

export function cleanAds(saved: unknown): Ad[] {
  const items = (saved as { items?: unknown } | null | undefined)?.items;
  if (!Array.isArray(items)) return DEFAULT_ADS;
  return items.filter((a) => a && a.id && a.kind in AD_KINDS).map((a) => ({
    ...blankAd(a.kind), ...a,
    tone: a.tone in TONES ? a.tone : "orange",
    spots: (a.spots || []).filter((s: string) => s in AD_SPOTS),
  }));
}

/** Dates are days in Kenya (UTC+3), whatever clock the visitor's device shows. */
export function kenyaDay(now = new Date()): { day: string; week: number } {
  const k = new Date(now.getTime() + 3 * 3600e3);
  return { day: k.toISOString().slice(0, 10), week: k.getUTCDay() };
}

export function datesRunning(start: string, end: string, now = new Date()): boolean {
  const { day } = kenyaDay(now);
  return (!start || day >= start) && (!end || day <= end);
}

/** A time like 2027-01-31T23:59, meant as Kenya time. */
export function kenyaTime(value: string): number {
  if (!value) return NaN;
  const full = value.length === 10 ? `${value}T23:59` : value;
  return Date.parse(/[zZ]|[+-]\d\d:\d\d$/.test(full) ? full : `${full}${full.length === 16 ? ":00" : ""}+03:00`);
}

export function flashRunning(flash: StoreSettings["flash"], now = Date.now()): boolean {
  if (!flash.on) return false;
  const end = kenyaTime(flash.end);
  return !flash.end || Number.isNaN(end) || now < end;
}

export function adRunning(ad: Ad, now = new Date()): boolean {
  return ad.on && datesRunning(ad.start, ad.end, now) && (!ad.days.length || ad.days.includes(kenyaDay(now).week));
}

export type AdState = "on" | "off" | "waiting" | "finished" | "other-day" | "incomplete";

export function adProblem(ad: Ad): string | null {
  if (!ad.spots.length) return "Choose at least one place.";
  if (ad.kind === "picture" && !ad.image && !ad.phoneImage) return "Add a picture.";
  if (ad.kind === "product" && !ad.productId) return "Choose a product.";
  if (ad.kind === "message" && !ad.title && !ad.text) return "Write a headline.";
  if (ad.kind === "row" && ad.source === "picked" && !ad.productIds.length) return "Choose the products.";
  if (ad.start && ad.end && ad.end < ad.start) return "The last day is before the first day.";
  return null;
}

export function adState(ad: Ad, now = new Date()): AdState {
  if (!ad.on) return "off";
  if (adProblem(ad)) return "incomplete";
  const { day } = kenyaDay(now);
  if (ad.end && day > ad.end) return "finished";
  if (ad.start && day < ad.start) return "waiting";
  return adRunning(ad, now) ? "on" : "other-day";
}

/** Device classes: phones up to 767 px, computers from 768 px. */
export const deviceClass = (d: Device) => (d === "phone" ? "md:hidden" : d === "computer" ? "hidden md:block" : "");

/** "whatsapp" and "call" are allowed as links, next to pages and full addresses. */
export function resolveLink(link: string, shop: StoreSettings["shop"]): string {
  const l = link.trim();
  if (l === "whatsapp") return whatsappLink(shop, `Hello ${shop.name}, I need help with `);
  if (l === "call") return `tel:${shop.phone.replace(/\s/g, "")}`;
  if (/^(https?:|tel:|mailto:|\/(?!\/))/i.test(l)) return l;
  return /^[\w-]+(\.[\w-]+)+/.test(l) ? `https://${l}` : "/shop";
}

export function whatsappLink(shop: StoreSettings["shop"], text: string): string {
  const n = (shop.whatsapp || shop.phone).replace(/\D/g, "").replace(/^0/, "254");
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
