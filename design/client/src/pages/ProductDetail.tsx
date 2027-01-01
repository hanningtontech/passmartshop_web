import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, ChevronLeft, ChevronRight, MapPin, Minus, Plus, RotateCcw, Share2, ShoppingCart, Star, Truck, Wallet, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Link, useLocation, useRoute } from "wouter";
import { addDoc, collection, doc, getDoc, getDocs, query, serverTimestamp, where } from "firebase/firestore";
import { toast } from "sonner";
import AdSlot from "@/components/store/Ads";
import Countdown from "@/components/store/Countdown";
import Picture from "@/components/store/Picture";
import ProductRow from "@/components/store/ProductRow";
import WhatsAppIcon from "@/components/store/WhatsAppIcon";
import { SITE_URL } from "@/config/site";
import { useAuth } from "@/contexts/AuthContext";
import { useBehavior } from "@/contexts/BehaviorContext";
import { useCart } from "@/contexts/CartContext";
import { useStore } from "@/contexts/SettingsContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { isAvailable, millis, ShopProduct, stockLeft, useShopData } from "@/hooks/useShopData";
import { trackEvent } from "@/lib/analytics";
import { db } from "@/lib/firebase";
import { formatCurrency } from "@/lib/imageUtils";
import { getPricing } from "@/lib/pricing";
import { getDisplayDescription, getDisplayImages, type Variant } from "@/lib/productUtils";
import { whatsappLink } from "@/lib/storeSettings";

type Review = { id: string; rating: number; comment: string; name: string; at: number };

const POINT_ICONS = [Truck, Wallet, RotateCcw, MapPin, BadgeCheck];

const Stars = ({ value, size = "h-4 w-4" }: { value: number; size?: string }) => (
  <span className="inline-flex" aria-label={`${value.toFixed(1)} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`${size} ${n <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-stone-300"}`} />)}</span>
);

/** "powerOutput" → "Power output" */
const label = (key: string) => {
  const words = key.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
const specText = (v: unknown): string =>
  v == null || v === "" ? "" : Array.isArray(v) ? v.map(specText).filter(Boolean).join(", ") : typeof v === "object" ? Object.entries(v).map(([k, x]) => `${label(k)}: ${specText(x)}`).join(", ") : v === true ? "Yes" : v === false ? "No" : String(v);

function Gallery({ images, name, badge }: { images: string[]; name: string; badge: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [full, setFull] = useState(false);
  const first = images[0];
  useEffect(() => {
    setAt(0);
    track.current?.scrollTo({ left: 0 });
  }, [first]);
  useEffect(() => {
    if (!full) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [full]);
  const show = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: ((i + images.length) % images.length) * el.clientWidth, behavior: "smooth" });
  };
  if (!images.length) return <div className="flex aspect-square items-center justify-center rounded-3xl bg-stone-100 text-stone-500">No picture yet</div>;
  return (
    <div>
      <div className="relative -mx-4 overflow-hidden bg-white sm:mx-0 sm:rounded-3xl sm:border sm:border-stone-200">
        <div ref={track} className="flex aspect-square snap-x snap-mandatory overflow-x-auto scrollbar-hide" onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {images.map((src, i) => (
            <button key={src} type="button" onClick={() => setFull(true)} className="h-full w-full shrink-0 snap-start" aria-label={`Open picture ${i + 1} large`}>
              <Picture src={src} size={1000} alt={i === 0 ? name : `${name}, picture ${i + 1}`} loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
        {badge}
        {images.length > 1 && (
          <>
            <span className="absolute bottom-3 right-3 rounded-full bg-stone-900/75 px-3 py-1 text-xs font-semibold text-white">{at + 1}/{images.length}</span>
            {[-1, 1].map((way) => <button key={way} type="button" onClick={() => show(at + way)} className={`absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-800 shadow hover:text-orange-700 md:flex ${way < 0 ? "left-3" : "right-3"}`} aria-label={way < 0 ? "Previous picture" : "Next picture"}>{way < 0 ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}</button>)}
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto p-0.5 scrollbar-hide">
          {images.map((src, i) => <button key={src} type="button" onClick={() => show(i)} aria-label={`Picture ${i + 1}`} className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 md:h-20 md:w-20 ${i === at ? "border-orange-600" : "border-stone-200 hover:border-stone-400"}`}><Picture src={src} alt="" className="h-full w-full object-cover" /></button>)}
        </div>
      )}
      {full && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-3" role="dialog" aria-modal="true" aria-label={name} onClick={() => setFull(false)}>
          <img src={images[at]} alt={name} className="max-h-full max-w-full object-contain" />
          <button type="button" autoFocus className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-stone-900" aria-label="Close the picture"><X className="h-6 w-6" /></button>
        </div>
      )}
    </div>
  );
}

function Reviews({ productId, reviews, reload }: { productId: string; reviews: Review[]; reload: () => void }) {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const field = "w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base outline-none focus:border-orange-500 md:text-sm";

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating) return toast.error("Choose the stars first");
    setBusy(true);
    try {
      const author = name.trim() || profile?.username || "Anonymous";
      await addDoc(collection(db, "reviews"), { productId, rating, comment: comment.trim().slice(0, 2000), authorName: author.slice(0, 60), userId: user?.uid ?? null, createdAt: serverTimestamp() });
      toast.success("Thank you for your review");
      setOpen(false);
      setRating(0);
      setComment("");
      reload();
    } catch {
      toast.error("The review was not saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {reviews.length ? <span className="flex items-center gap-2"><b className="text-3xl">{average.toFixed(1)}</b><span><Stars value={average} /><span className="block text-xs text-stone-600">{reviews.length} {reviews.length === 1 ? "review" : "reviews"}</span></span></span> : <span className="text-stone-600">No reviews yet. Did you buy this? Be the first.</span>}
        {!open && <button type="button" onClick={() => setOpen(true)} className="h-11 rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-800 hover:border-orange-500 hover:text-orange-700">Write a review</button>}
      </div>
      {open && (
        <form onSubmit={send} className="mt-4 space-y-4 rounded-2xl border border-stone-200 bg-white p-4 md:p-5">
          <div className="flex" role="radiogroup" aria-label="Stars">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)} className="p-1.5"><Star className={`h-8 w-8 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-stone-300"}`} /></button>)}</div>
          <label className="block text-sm font-semibold">Your review<textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={4} maxLength={2000} className={`${field} mt-1.5 py-3 font-normal`} /></label>
          <label className="block text-sm font-semibold">Your name (optional)<input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={`${field} mt-1.5 h-11 font-normal`} /></label>
          <div className="flex gap-2"><button disabled={busy} className="h-11 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60">{busy ? "Saving" : "Send review"}</button><button type="button" onClick={() => setOpen(false)} className="h-11 rounded-xl px-4 text-sm font-semibold text-stone-700 hover:bg-stone-100">Cancel</button></div>
        </form>
      )}
      <ul className="mt-5 divide-y divide-stone-200">
        {reviews.map((r) => <li key={r.id} className="py-4"><span className="flex flex-wrap items-center gap-x-3 gap-y-1"><Stars value={r.rating} /><b className="text-sm">{r.name}</b>{r.at > 0 && <span className="text-xs text-stone-500">{new Date(r.at).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</span>}</span>{r.comment && <p className="mt-1.5 whitespace-pre-line text-stone-700">{r.comment}</p>}</li>)}
      </ul>
    </div>
  );
}

export default function ProductDetail() {
  const [, params] = useRoute("/product/:id");
  const id = params?.id ?? "";
  return <ProductPage key={id} id={id} />;
}

function ProductPage({ id }: { id: string }) {
  const [, go] = useLocation();
  const { settings, flashOn } = useStore();
  const shop = useShopData();
  const { addToCart, items: cart } = useCart();
  const { recordProductView } = useBehavior();
  const view = settings.product;

  // The page opens from the shared list, or from its own document when the list is still loading.
  const [own, setOwn] = useState<ShopProduct | null | undefined>(undefined);
  const listed = shop.byProductId.get(id);
  const product = listed ?? own ?? undefined;
  useEffect(() => {
    if (listed || !id) return;
    let gone = false;
    getDoc(doc(db, "products", id)).then((s) => !gone && setOwn(s.exists() ? ({ id: s.id, ...s.data() } as ShopProduct) : null)).catch(() => !gone && setOwn(null));
    return () => { gone = true; };
  }, [id, Boolean(listed)]);

  const [optionId, setOptionId] = useState<string | null>(null);
  const [wanted, setQuantity] = useState(1);
  const [tab, setTab] = useState("about");
  const [reviews, setReviews] = useState<Review[]>([]);
  const options = product?.subProducts ?? [];
  const optionStock = (v: Variant) => (v.stockCount === undefined || v.stockCount === "" ? null : Number(v.stockCount));
  const option = options.find((v) => String(v.id) === optionId) ?? options.find((v) => optionStock(v) !== 0) ?? options[0] ?? null;

  const loadReviews = () => {
    getDocs(query(collection(db, "reviews"), where("productId", "==", id)))
      .then((snap) => setReviews(snap.docs.map((d) => {
        const r = d.data();
        return { id: d.id, rating: Number(r.rating) || 0, comment: String(r.comment ?? ""), name: String(r.username || r.authorName || "Anonymous"), at: millis(r.createdAt) };
      }).sort((a, b) => b.at - a.at)))
      .catch(() => setReviews([]));
  };
  useEffect(() => {
    if (view.reviews && id) loadReviews();
  }, [id, view.reviews]);

  const categoryId = product?.categoryId ?? null;
  const known = Boolean(product);
  useEffect(() => {
    if (!known || !product) return;
    recordProductView(id, categoryId);
    trackEvent("view_item", { item_id: id, item_name: product.name });
    fetch(`${String(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")}/health/db`, { mode: "no-cors" }).catch(() => {}); // wakes the order server
  }, [known, id]);

  const path = product ? shop.pathOf(product.categoryId) : [];
  const cost = product ? getPricing(product, option, flashOn) : { price: 0, was: null, off: 0, flash: false, from: false };
  const images = useMemo(() => {
    if (!product) return [];
    const list = [...getDisplayImages(product, option), ...(product.images ?? [])].filter(Boolean);
    return Array.from(new Set(list));
  }, [product, option?.id]);
  const description = product ? getDisplayDescription(product, option) : "";
  const left = product ? (option ? optionStock(option) : stockLeft(product as never)) : null;
  const available = Boolean(product) && product!.inStock !== false && left !== 0;
  const inCart = cart.filter((i) => String(i.id) === id && (i.variantId || "") === String(option?.id ?? "")).reduce((n, i) => n + i.quantity, 0);
  const most = left === null ? 99 : Math.max(0, left - inCart);
  const quantity = Math.min(wanted, Math.max(1, most));
  const url = `${SITE_URL.replace(/\/$/, "")}/product/${id}`;
  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const related = useMemo(() => {
    if (!product) return [];
    const tags = new Set((product.tags ?? []).map((t) => String(t).toLowerCase()));
    const root = path[0]?.id;
    return shop.ranked
      .filter((p) => p.id !== id && isAvailable(p))
      .map((p) => ({ p, n: (p.categoryId === product.categoryId ? 6 : 0) + (root && shop.inCategory(p, root) ? 3 : 0) + Math.min(4, (p.tags ?? []).filter((t) => tags.has(String(t).toLowerCase())).length) }))
      .filter((r) => r.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 10)
      .map((r) => r.p);
  }, [product, shop.ranked]);

  usePageMeta({
    title: product?.name ?? "Product",
    description: (product?.shortDescription || description || `Buy it at ${settings.shop.name}.`).replace(/[#*_\n]+/g, " ").slice(0, 300),
    canonicalPath: `/product/${id}`,
    image: images[0]?.startsWith("http") ? images[0] : undefined,
    ogType: "product",
  });

  useEffect(() => {
    if (!product) return;
    const base = SITE_URL.replace(/\/$/, "");
    const crumbs = [{ name: "Home", item: `${base}/` }, { name: "Shop", item: `${base}/shop` }, ...path.map((c) => ({ name: String(c.name), item: `${base}/shop?category=${encodeURIComponent(String(c.slug ?? c.id))}` })), { name: product.name, item: url }];
    document.getElementById("product-jsonld")?.remove();
    const el = document.createElement("script");
    el.id = "product-jsonld";
    el.type = "application/ld+json";
    el.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Product", name: product.name, description: product.shortDescription || description, image: images, url, sku: option?.sku || id,
          offers: { "@type": "Offer", price: cost.price, priceCurrency: "KES", availability: `https://schema.org/${available ? "InStock" : "OutOfStock"}`, url },
          ...(reviews.length ? { aggregateRating: { "@type": "AggregateRating", ratingValue: average.toFixed(1), reviewCount: reviews.length, bestRating: 5 } } : {}),
        },
        { "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })) },
      ],
    });
    document.head.appendChild(el);
    return () => el.remove();
  }, [product, option?.id, cost.price, available, reviews]);

  if (!product) {
    if (own === undefined) return <div className="container grid gap-8 py-4 md:grid-cols-2 md:py-8"><div className="aspect-square animate-pulse rounded-3xl bg-stone-200" /><div className="space-y-4"><div className="h-8 animate-pulse rounded-xl bg-stone-200" /><div className="h-10 w-1/2 animate-pulse rounded-xl bg-stone-200" /></div></div>;
    return (
      <div className="container py-16 text-center">
        <h1 className="text-2xl font-bold sm:text-2xl md:text-3xl">This product is no longer here</h1>
        <Link href="/shop" className="mt-6 inline-flex h-12 items-center rounded-xl bg-orange-600 px-6 font-semibold text-white hover:bg-orange-700">See all products</Link>
      </div>
    );
  }

  const add = (): boolean => {
    if (most <= 0) {
      toast.info("All we have is already in your cart");
      return inCart > 0;
    }
    addToCart({ id: product.id, name: product.name, basePrice: String(cost.price), images, ...(option && { variantId: String(option.id), variantName: option.name, variantSku: option.sku }) }, quantity);
    trackEvent("add_to_cart", { item_id: id, item_name: product.name, value: cost.price * quantity, currency: "KES" });
    return true;
  };
  const addOnly = () => {
    if (add() && most > 0) toast.success("Added to your cart", { action: { label: "Open cart", onClick: () => go("/cart") } });
    setQuantity(1);
  };
  const buy = () => add() && go("/checkout");
  const message = Object.entries({ product: option ? `${product.name} (${option.name})` : product.name, price: `KSh ${formatCurrency(cost.price)}`, quantity: String(quantity), link: url })
    .reduce((text, [k, v]) => text.split(`{${k}}`).join(v), view.whatsappMessage);
  const chat = whatsappLink(settings.shop, message);
  const share = async () => {
    if (navigator.share) return void navigator.share({ title: product.name, url }).catch(() => {});
    await navigator.clipboard?.writeText(url).catch(() => {});
    toast.success("Link copied");
  };

  const specs = Object.entries(product.specifications ?? {}).map(([k, v]) => [label(k), specText(v)] as const).filter(([, v]) => v);
  const parts: [string, string, ReactNode][] = [
    ["about", "Description", description ? <div className="prose prose-stone max-w-none text-[15px] leading-relaxed text-stone-700 [&_h1]:text-lg [&_h2]:text-lg [&_h3]:text-base [&_li]:my-1 [&_p]:my-3 [&_ul]:list-disc [&_ul]:pl-5"><ReactMarkdown>{description}</ReactMarkdown></div> : null],
    ["specs", "Specifications", specs.length ? <dl className="overflow-hidden rounded-2xl border border-stone-200">{specs.map(([k, v]) => <div key={k} className="grid grid-cols-[2fr_3fr] gap-3 border-b border-stone-200 px-4 py-3 text-sm last:border-0 odd:bg-stone-50"><dt className="text-stone-600">{k}</dt><dd className="font-medium text-stone-900">{v}</dd></div>)}</dl> : null],
    ["reviews", reviews.length ? `Reviews (${reviews.length})` : "Reviews", view.reviews ? <Reviews productId={id} reviews={reviews} reload={loadReviews} /> : null],
  ];
  const content = parts.filter(([, , node]) => node);
  const current = content.find(([k]) => k === tab) ?? content[0];
  const adCategories = path.map((c) => c.id);
  const main = "flex h-13 flex-1 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="container pb-4 sm:pt-4 md:pt-6">
      <nav className="mb-4 hidden items-center gap-1 text-sm text-stone-600 sm:flex" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-orange-700">Home</Link><ChevronRight className="h-3.5 w-3.5 shrink-0" />
        {path.map((c) => <span key={c.id} className="inline-flex shrink-0 items-center gap-1"><Link href={`/shop?category=${encodeURIComponent(String(c.slug ?? c.id))}`} className="hover:text-orange-700">{c.name}</Link><ChevronRight className="h-3.5 w-3.5" /></span>)}
        <span className="truncate text-stone-900">{product.name}</span>
      </nav>

      <div className="grid gap-5 md:grid-cols-2 md:gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="min-w-0"><Gallery images={images} name={product.name} badge={cost.off > 0 && <b className="absolute left-3 top-3 rounded-lg bg-red-600 px-2.5 py-1 text-sm font-bold text-white">-{cost.off}%</b>} /></div>

        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-xl font-bold leading-snug tracking-tight text-stone-900 sm:text-2xl md:text-3xl">{product.name}</h1>
            {view.showShare && <button type="button" onClick={share} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stone-200 text-stone-700 hover:border-orange-500 hover:text-orange-700" aria-label="Share this product"><Share2 className="h-5 w-5" /></button>}
          </div>
          {reviews.length > 0 && <a href="#details" onClick={() => setTab("reviews")} className="mt-2 inline-flex items-center gap-2 text-sm text-stone-600 hover:text-orange-700"><Stars value={average} />{average.toFixed(1)} ({reviews.length})</a>}
          <p className="mt-3 flex flex-wrap items-baseline gap-x-3 text-3xl font-extrabold tracking-tight text-orange-700 sm:text-3xl md:text-4xl">KSh {formatCurrency(cost.price)}{cost.was && <s className="text-lg font-normal tracking-normal text-stone-500">KSh {formatCurrency(cost.was)}</s>}</p>
          {cost.flash && settings.flash.end && <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-orange-100 p-3 text-sm font-semibold text-orange-900">{settings.flash.title} ends in<Countdown end={settings.flash.end} /></div>}
          <p className={`mt-3 text-sm font-semibold sm:text-sm ${!available ? "text-red-700" : left !== null && left <= 5 ? "text-amber-700" : "text-green-700"}`}>{!available ? "Out of stock" : view.showStockCount && left !== null ? (left <= 5 ? `Only ${left} left` : `In stock, ${left} available`) : "In stock"}</p>
          {product.shortDescription && <p className="mt-3 text-stone-700">{product.shortDescription}</p>}

          {options.length > 0 && (
            <fieldset className="mt-5">
              <legend className="mb-2 text-sm font-semibold text-stone-900">Choose an option</legend>
              <div className="flex flex-wrap gap-2">
                {options.map((v) => {
                  const gone = optionStock(v) === 0;
                  const on = v.id === option?.id;
                  const price = Number(v.price);
                  return (
                    <button key={v.id} type="button" disabled={gone} aria-pressed={on} onClick={() => { setOptionId(String(v.id)); setQuantity(1); }}
                      className={`min-h-12 rounded-xl border px-4 py-2 text-left text-sm ${on ? "border-orange-600 bg-orange-50 text-orange-900 ring-1 ring-orange-600" : "border-stone-300 bg-white text-stone-800 hover:border-orange-400"} ${gone ? "opacity-50" : ""}`}>
                      <b className="block font-semibold">{v.name}</b>{price > 0 && <span className="text-xs text-stone-600">KSh {formatCurrency(price)}</span>}{gone && <span className="text-xs text-red-700"> Sold out</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}
          {view.showSku && option?.sku && <p className="mt-3 text-xs text-stone-500 sm:text-xs">Code: {option.sku}</p>}

          {available && (
            <div className="mt-5 flex items-center gap-4">
              <span className="text-sm font-semibold text-stone-900">Quantity</span>
              <span className="inline-flex items-center rounded-xl border border-stone-300 bg-white">
                <button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))} disabled={quantity <= 1} className="flex h-11 w-11 items-center justify-center disabled:opacity-35" aria-label="One less"><Minus className="h-4 w-4" /></button>
                <b className="min-w-8 text-center tabular-nums" aria-live="polite">{quantity}</b>
                <button type="button" onClick={() => setQuantity(Math.min(most, quantity + 1))} disabled={quantity >= most} className="flex h-11 w-11 items-center justify-center disabled:opacity-35" aria-label="One more"><Plus className="h-4 w-4" /></button>
              </span>
              {inCart > 0 && <Link href="/cart" className="text-sm font-medium text-orange-700 underline underline-offset-4">{inCart} in your cart</Link>}
            </div>
          )}

          <div className={`mt-5 gap-3 ${view.stickyBar ? "hidden md:flex" : "flex"}`}>
            <button type="button" onClick={addOnly} disabled={!available} className={`${main} ${view.buyNow ? "border-2 border-orange-600 bg-white text-orange-700 hover:bg-orange-50" : "bg-orange-600 text-white hover:bg-orange-700"}`}><ShoppingCart className="h-5 w-5" />Add to cart</button>
            {view.buyNow && <button type="button" onClick={buy} disabled={!available} className={`${main} bg-orange-600 text-white hover:bg-orange-700`}>Buy now</button>}
          </div>
          {view.whatsapp && <a href={chat} target="_blank" rel="noopener" onClick={() => trackEvent("whatsapp_click", { place: "product", item_name: product.name })} className="mt-3 flex h-13 items-center justify-center gap-2 rounded-xl bg-green-700 text-[15px] font-semibold text-white hover:bg-green-800"><WhatsAppIcon />Order on WhatsApp</a>}

          <AdSlot spot="product_buy" categoryIds={adCategories} small className="mt-5" />

          {view.points.some((p) => p.title) && (
            <ul className="mt-6 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white px-4">
              {view.points.filter((p) => p.title).map((p, i) => {
                const Icon = POINT_ICONS[i % POINT_ICONS.length];
                return <li key={`${p.title}${i}`} className="flex gap-3 py-3.5"><Icon className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" /><span className="text-sm"><b className="block text-stone-900">{p.title}</b><span className="text-stone-600">{p.text}</span></span></li>;
              })}
            </ul>
          )}
        </div>
      </div>

      <div id="details" className="mt-10 max-w-4xl scroll-mt-32 md:mt-14">
        {view.details === "tabs" ? (
          <>
            <div className="mb-5 flex gap-6 overflow-x-auto border-b border-stone-200 scrollbar-hide" role="tablist">{content.map(([k, name]) => <button key={k} type="button" role="tab" aria-selected={k === current?.[0]} onClick={() => setTab(k)} className={`h-12 shrink-0 border-b-2 text-[15px] font-semibold ${k === current?.[0] ? "border-orange-600 text-orange-700" : "border-transparent text-stone-600 hover:text-stone-900"}`}>{name}</button>)}</div>
            {current?.[2]}
          </>
        ) : (
          <div className="space-y-10">{content.map(([k, name, node]) => <section key={k}><h2 className="mb-3 text-xl font-bold tracking-tight sm:text-xl md:text-2xl">{name}</h2>{node}</section>)}</div>
        )}
      </div>

      <AdSlot spot="product_end" categoryIds={adCategories} className="mt-10" />
      {view.related && related.length > 0 && <section className="mt-10 md:mt-14"><h2 className="mb-4 text-xl font-bold tracking-tight sm:text-xl md:text-2xl">{view.relatedTitle}</h2><ProductRow products={related} /></section>}

      {view.stickyBar && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white px-3 pb-[max(.625rem,env(safe-area-inset-bottom))] pt-2.5 md:hidden print:hidden">
          <div className="flex gap-2">
            <Link href="/cart" className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-stone-300 text-stone-800" aria-label="Open the cart"><ShoppingCart className="h-5 w-5" />{cart.length > 0 && <b className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] text-white">{cart.reduce((n, i) => n + i.quantity, 0)}</b>}</Link>
            <button type="button" onClick={addOnly} disabled={!available} className={`h-12 flex-1 rounded-xl text-sm font-semibold disabled:opacity-50 ${view.buyNow ? "border-2 border-orange-600 text-orange-700" : "bg-orange-600 text-white"}`}>{available ? "Add to cart" : "Out of stock"}</button>
            {view.buyNow && available && <button type="button" onClick={buy} className="h-12 flex-1 rounded-xl bg-orange-600 text-sm font-semibold text-white">Buy now</button>}
          </div>
        </div>
      )}
    </div>
  );
}
