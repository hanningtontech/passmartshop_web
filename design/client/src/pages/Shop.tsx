import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import ProductCard from "@/components/ProductCard";
import AdSlot from "@/components/store/Ads";
import Picture from "@/components/store/Picture";
import WhatsAppIcon from "@/components/store/WhatsAppIcon";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useStore } from "@/contexts/SettingsContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { millis, useShopData } from "@/hooks/useShopData";
import { getPricing } from "@/lib/pricing";
import { searchProducts } from "@/lib/search";
import { whatsappLink } from "@/lib/storeSettings";

export const SORTS: Record<string, string> = {
  recommended: "Recommended",
  bestselling: "Best selling",
  newest: "Newest",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
  discount: "Biggest discount",
};

const PHONE: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2" };
const COMPUTER: Record<number, string> = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-3 xl:grid-cols-4", 5: "lg:grid-cols-4 xl:grid-cols-5" };
const AD_EVERY = 12;

function PriceForm({ min, max, apply }: { min: string; max: string; apply: (min: string, max: string) => void }) {
  const [from, setFrom] = useState(min);
  const [to, setTo] = useState(max);
  useEffect(() => { setFrom(min); setTo(max); }, [min, max]);
  const field = "h-11 w-full min-w-0 rounded-xl border border-stone-300 bg-white px-3 text-base outline-none focus:border-orange-500 md:text-sm";
  return (
    <form onSubmit={(e) => { e.preventDefault(); apply(from, to); }} className="flex items-center gap-2">
      <input inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value.replace(/\D/g, ""))} placeholder="From" aria-label="Lowest price" className={field} />
      <input inputMode="numeric" value={to} onChange={(e) => setTo(e.target.value.replace(/\D/g, ""))} placeholder="To" aria-label="Highest price" className={field} />
      <button type="submit" className="h-11 shrink-0 rounded-xl bg-stone-900 px-4 text-sm font-semibold text-white hover:bg-stone-700">Go</button>
    </form>
  );
}

export default function Shop() {
  const [, go] = useLocation();
  const params = new URLSearchParams(useSearch());
  const { settings, flashOn } = useStore();
  const shop = useShopData();
  const list = settings.listing;
  const [filtersOpen, setFiltersOpen] = useState(false);

  const slug = params.get("category") ?? "";
  const search = params.get("search") ?? "";
  const sort = params.get("sort") && params.get("sort")! in SORTS ? params.get("sort")! : search ? "match" : list.sort in SORTS ? list.sort : "recommended";
  const min = params.get("minPrice") ?? "";
  const max = params.get("maxPrice") ?? "";
  const inStock = params.get("inStock") === "1";
  const sale = params.get("sale") === "1";
  const fresh = params.get("new") === "1";
  const perPage = Math.max(8, list.perPage);
  const category = shop.withProducts.find((c) => c.slug === slug || c.id === slug);
  const path = category ? shop.pathOf(category.id) : [];
  const unknown = Boolean(slug) && !category && !shop.loading;

  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    next.delete("focus");
    for (const [k, v] of Object.entries(changes)) v ? next.set(k, v) : next.delete(k);
    const q = next.toString();
    go(q ? `/shop?${q}` : "/shop");
  };

  const products = useMemo(() => {
    const names = (p: (typeof shop.ranked)[number]) => shop.pathOf(p.categoryId).map((c) => c.name).join(" ");
    const cost = new Map(shop.ranked.map((p) => [p.id, getPricing(p, null, flashOn)]));
    const found = (search ? searchProducts(shop.ranked, search, names) : shop.ranked).filter((p) => {
      const c = cost.get(p.id)!;
      return (!category || shop.inCategory(p, category.id)) && (!min || c.price >= Number(min)) && (!max || c.price <= Number(max)) && (!inStock || p.inStock !== false) && (!sale || c.off > 0) && (!fresh || p.isNew);
    });
    const by: Record<string, (a: (typeof found)[number], b: (typeof found)[number]) => number> = {
      price_asc: (a, b) => cost.get(a.id)!.price - cost.get(b.id)!.price,
      price_desc: (a, b) => cost.get(b.id)!.price - cost.get(a.id)!.price,
      discount: (a, b) => cost.get(b.id)!.off - cost.get(a.id)!.off,
      newest: (a, b) => millis(b.createdAt) - millis(a.createdAt),
      bestselling: (a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0),
    };
    return by[sort] ? [...found].sort(by[sort]) : found;
  }, [shop.ranked, flashOn, search, category?.id, min, max, inStock, sale, fresh, sort]);

  const [shown, setShown] = useState(perPage);
  const key = params.toString();
  useEffect(() => {
    setShown(perPage);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [key, perPage]);

  const title = search ? `Results for “${search}”` : category ? category.name : sale ? "Offers" : "All products";
  const canonical = category && !search ? `/shop?category=${encodeURIComponent(category.slug)}` : "/shop";
  usePageMeta({
    title: search ? `Search: ${search}` : category ? category.name : "Shop",
    description: category ? `Buy ${category.name} at ${settings.shop.name}. ${settings.delivery.insideText}. ${settings.delivery.paymentText}.` : `Home goods, furniture and electronics at ${settings.shop.name}. ${settings.delivery.insideText}.`,
    canonicalPath: canonical,
    robots: search ? "noindex, follow" : undefined,
  });

  const chips = ([
    min && { label: `From KSh ${min}`, off: { minPrice: "" } },
    max && { label: `Up to KSh ${max}`, off: { maxPrice: "" } },
    inStock && { label: "In stock", off: { inStock: "" } },
    sale && { label: "On offer", off: { sale: "" } },
    fresh && { label: "New", off: { new: "" } },
  ] as ("" | false | { label: string; off: Record<string, string> })[]).filter((c) => !!c);
  const subs = category ? shop.children(category.id) : shop.roots;
  const adCategories = path.map((c) => c.id);

  const check = (on: boolean, label: string, param: string) => (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-stone-800">
      <input type="checkbox" checked={on} onChange={() => set({ [param]: on ? "" : "1" })} className="h-5 w-5 accent-orange-600" />{label}
    </label>
  );
  const filters = (
    <div className="space-y-6">
      <div>
        <b className="mb-2 block text-sm text-stone-900">Category</b>
        <ul>
          <li><button type="button" onClick={() => { set({ category: "" }); setFiltersOpen(false); }} className={`min-h-10 w-full text-left text-sm ${category ? "text-stone-700 hover:text-orange-700" : "font-semibold text-orange-700"}`}>All products</button></li>
          {shop.roots.map((c) => {
            const on = path.some((p) => p.id === c.id);
            return (
              <li key={c.id}>
                <button type="button" onClick={() => { set({ category: c.slug }); setFiltersOpen(false); }} className={`flex min-h-10 w-full items-center justify-between gap-2 text-left text-sm ${on ? "font-semibold text-orange-700" : "text-stone-700 hover:text-orange-700"}`}>{c.name}<span className="text-xs font-normal text-stone-500">{c.count}</span></button>
                {on && shop.children(c.id).map((k) => <button key={k.id} type="button" onClick={() => { set({ category: k.slug }); setFiltersOpen(false); }} className={`flex min-h-10 w-full items-center justify-between gap-2 pl-4 text-left text-sm ${k.id === category?.id ? "font-semibold text-orange-700" : "text-stone-600 hover:text-orange-700"}`}>{k.name}<span className="text-xs font-normal text-stone-500">{k.count}</span></button>)}
              </li>
            );
          })}
        </ul>
      </div>
      <div><b className="mb-2 block text-sm text-stone-900">Price, KSh</b><PriceForm min={min} max={max} apply={(minPrice, maxPrice) => { set({ minPrice, maxPrice }); setFiltersOpen(false); }} /></div>
      <div><b className="mb-1 block text-sm text-stone-900">Show only</b>{check(inStock, "In stock", "inStock")}{check(sale, "On offer", "sale")}{check(fresh, "New", "new")}</div>
    </div>
  );

  return (
    <div className="container py-4 md:py-7">
      <nav className="mb-2 flex flex-wrap items-center gap-1 text-sm text-stone-600" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-orange-700">Home</Link><ChevronRight className="h-3.5 w-3.5" />
        {path.length || search ? <Link href="/shop" className="hover:text-orange-700">Shop</Link> : <span className="text-stone-900">Shop</span>}
        {path.map((c, i) => <Fragment key={c.id}><ChevronRight className="h-3.5 w-3.5" />{i < path.length - 1 ? <Link href={`/shop?category=${encodeURIComponent(String(c.slug ?? c.id))}`} className="hover:text-orange-700">{c.name}</Link> : <span className="text-stone-900">{c.name}</span>}</Fragment>)}
      </nav>
      <h1 className="mb-4 text-2xl font-bold tracking-tight text-stone-900 sm:text-2xl md:mb-5 md:text-4xl">{title}</h1>

      <AdSlot spot="shop_top" categoryIds={adCategories} className="mb-5 md:mb-7" />

      {!search && subs.length > 1 && (
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 scrollbar-hide sm:-mx-6 sm:px-6 lg:hidden">
          {subs.map((c) => (
            <Link key={c.id} href={`/shop?category=${encodeURIComponent(c.slug)}`} className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-stone-200 bg-white pl-1 pr-4 text-sm font-medium text-stone-800">
              <Picture src={c.picture} alt="" className="h-9 w-9 rounded-full object-cover" />{c.name}
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="hidden lg:block"><div className="sticky top-36 max-h-[calc(100vh-10rem)] overflow-y-auto pr-3">{filters}</div></aside>
        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="text-sm text-stone-600" aria-live="polite">{shop.loading ? "Loading" : `${products.length} ${products.length === 1 ? "product" : "products"}`}</span>
            <span className="flex gap-2">
              <button type="button" onClick={() => setFiltersOpen(true)} className="inline-flex h-11 items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 lg:hidden"><SlidersHorizontal className="h-4 w-4" />Filter{chips.length > 0 && ` (${chips.length})`}</button>
              <select value={sort} onChange={(e) => set({ sort: e.target.value === "match" ? "" : e.target.value })} aria-label="Sort products" className="h-11 max-w-[11.5rem] rounded-xl border border-stone-300 bg-white px-3 text-sm font-medium text-stone-800">
                {search && <option value="match">Best match</option>}
                {Object.entries(SORTS).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
              </select>
            </span>
          </div>
          {chips.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {chips.map((c) => <button key={c.label} type="button" onClick={() => set(c.off)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-orange-100 px-3.5 text-sm font-medium text-orange-900 hover:bg-orange-200">{c.label}<X className="h-3.5 w-3.5" aria-label="remove" /></button>)}
            </div>
          )}

          {shop.failed ? (
            <div className="rounded-3xl border border-amber-300 bg-amber-50 p-8 text-center text-amber-900"><b className="block text-lg">The products did not load</b><button type="button" onClick={shop.retry} className="mt-4 h-11 rounded-xl bg-amber-900 px-5 text-sm font-semibold text-white">Try again</button></div>
          ) : shop.loading ? (
            <div className={`grid gap-2.5 sm:gap-4 md:grid-cols-3 ${PHONE[list.phoneColumns] ?? PHONE[2]} ${COMPUTER[list.computerColumns] ?? COMPUTER[4]}`}>{[...Array(8)].map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-stone-200" />)}</div>
          ) : !products.length || unknown ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center md:p-14">
              <b className="block text-xl text-stone-900">Nothing found here</b>
              <p className="mx-auto mt-2 max-w-sm text-stone-600">Try another word, or ask us. We may have it in the shop.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a href={whatsappLink(settings.shop, `Hello ${settings.shop.name}, do you have ${search || "this"}?`)} target="_blank" rel="noopener" className="inline-flex h-11 items-center gap-2 rounded-xl bg-green-700 px-5 text-sm font-semibold text-white hover:bg-green-800"><WhatsAppIcon />Ask on WhatsApp</a>
                <Link href="/shop" className="inline-flex h-11 items-center rounded-xl border border-stone-300 px-5 text-sm font-semibold text-stone-800 hover:border-orange-500">See all products</Link>
              </div>
            </div>
          ) : (
            <>
              <div className={`grid gap-2.5 sm:gap-4 md:grid-cols-3 ${PHONE[list.phoneColumns] ?? PHONE[2]} ${COMPUTER[list.computerColumns] ?? COMPUTER[4]}`}>
                {products.slice(0, shown).map((p, i) => (
                  <Fragment key={p.id}>
                    <ProductCard product={p} />
                    {i === Math.min(AD_EVERY, products.length) - 1 && <AdSlot spot="shop_grid" categoryIds={adCategories} className="col-span-full my-2" />}
                  </Fragment>
                ))}
              </div>
              {products.length > shown && (
                <div className="mt-8 text-center">
                  <p className="mb-3 text-stone-600">{shown} of {products.length}</p>
                  <button type="button" onClick={() => setShown((n) => n + perPage)} className="h-12 rounded-xl border border-orange-600 px-8 text-sm font-semibold text-orange-700 hover:bg-orange-50">Show more</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] gap-0 rounded-t-3xl">
          <SheetHeader className="border-b border-stone-200"><SheetTitle>Filter</SheetTitle></SheetHeader>
          <div className="overflow-y-auto p-4">{filters}</div>
          <div className="border-t border-stone-200 p-4"><button type="button" onClick={() => setFiltersOpen(false)} className="h-12 w-full rounded-xl bg-orange-600 font-semibold text-white">Show {products.length} products</button></div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
