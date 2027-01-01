import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import Picture from "@/components/store/Picture";
import { useBehavior } from "@/contexts/BehaviorContext";
import { useStore } from "@/contexts/SettingsContext";
import { useShopData } from "@/hooks/useShopData";
import { formatCurrency } from "@/lib/imageUtils";
import { getPricing } from "@/lib/pricing";
import { getThumbnail } from "@/lib/productUtils";
import { searchProducts } from "@/lib/search";

/** Search with products while typing, and the owner's popular searches when empty. */
export default function SearchBox({ className = "" }: { className?: string }) {
  const params = useSearch();
  const [, go] = useLocation();
  const { settings, flashOn } = useStore();
  const { recordSearch } = useBehavior();
  const shop = useShopData();
  const fromUrl = new URLSearchParams(params).get("search") ?? "";
  const [text, setText] = useState(fromUrl);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLFormElement>(null);

  useEffect(() => setText(fromUrl), [fromUrl]);
  useEffect(() => {
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, []);

  const found = useMemo(
    () => (text.trim().length > 1 ? searchProducts(shop.ranked, text, (p) => shop.pathOf(p.categoryId).map((c) => c.name).join(" ")).slice(0, 6) : []),
    [text, shop.ranked]
  );
  const search = (q: string) => {
    setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
    if (q.trim()) recordSearch(q.trim());
    go(q.trim() ? `/shop?search=${encodeURIComponent(q.trim())}` : "/shop");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    search(text);
  };
  const popular = settings.header.searches.filter(Boolean);

  return (
    <form ref={box} onSubmit={submit} role="search" className={`relative ${className}`} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <div className="flex h-11 items-center rounded-xl border border-stone-300 bg-white pl-3.5 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/25">
        <input type="text" enterKeyHint="search" value={text} onChange={(e) => { setText(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          placeholder="Search products" aria-label="Search products" autoComplete="off" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-stone-500 md:text-[15px]" />
        {text && <button type="button" onClick={() => { setText(""); setOpen(true); }} className="flex h-10 w-10 items-center justify-center text-stone-500 hover:text-stone-800" aria-label="Clear search"><X className="h-4 w-4" /></button>}
        <button type="submit" className="m-1 flex h-9 w-11 items-center justify-center rounded-lg bg-orange-600 text-white hover:bg-orange-700" aria-label="Search"><Search className="h-4.5 w-4.5" /></button>
      </div>
      {open && (found.length > 0 || (!text.trim() && popular.length > 0)) && (
        <div className="absolute inset-x-0 top-full z-50 mt-1.5 max-h-[70vh] overflow-y-auto rounded-2xl border border-stone-200 bg-white p-2 shadow-xl">
          {found.length ? (
            <>
              {found.map((p) => {
                const cost = getPricing(p, null, flashOn);
                return (
                  <Link key={p.id} href={`/product/${p.id}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl p-2 hover:bg-orange-50">
                    <Picture src={getThumbnail(p)} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-stone-100 object-cover" />
                    <span className="line-clamp-2 min-w-0 flex-1 text-sm leading-tight text-stone-800">{p.name}</span>
                    <b className="whitespace-nowrap text-sm text-orange-700">KSh {formatCurrency(cost.price)}</b>
                  </Link>
                );
              })}
              <button type="submit" className="mt-1 w-full rounded-xl py-2.5 text-sm font-semibold text-orange-700 hover:bg-orange-50">See all results</button>
            </>
          ) : (
            <div className="p-2">
              <p className="mb-2 text-xs sm:text-xs font-semibold text-stone-500">Popular searches</p>
              <div className="flex flex-wrap gap-2">
                {popular.map((s) => <button key={s} type="button" onClick={() => { setText(s); search(s); }} className="h-9 rounded-full border border-stone-200 px-3.5 text-sm text-stone-800 hover:border-orange-400 hover:text-orange-700">{s}</button>)}
              </div>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
