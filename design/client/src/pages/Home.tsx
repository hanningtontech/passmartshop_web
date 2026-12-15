import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, Flame, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { FLASH_SALE_END_DATE, FLASH_SALE_TITLE, isFlashSaleActive } from "@/config/flashSale";
import { STORE_PHONE, STORE_PHONE_E164 } from "@/config/site";
import { ProgressiveImage } from "@/components/ProgressiveImage";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useBehavior } from "@/contexts/BehaviorContext";
import {
  CatalogProduct,
  computeRankScore,
  rootCategories,
  useCategoriesCatalog,
  useProductsCatalog,
} from "@/hooks/useCatalog";

function useCountdown(endDate: Date) {
  const [left, setLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  useEffect(() => {
    const tick = () => {
      const now = new Date().getTime();
      const end = endDate.getTime();
      const diff = Math.max(0, end - now);
      setLeft({
        days: Math.floor(diff / (24 * 60 * 60 * 1000)),
        hours: Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)),
        minutes: Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000)),
        seconds: Math.floor((diff % (60 * 1000)) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endDate]);
  return left;
}

function SectionHeader({
  title,
  href,
  linkLabel = "See all",
}: {
  title: string;
  href: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex justify-between items-center gap-3 mb-4">
      <h2 className="text-lg sm:text-xl font-bold text-gray-900">{title}</h2>
      <Link href={href}>
        <a className="text-sm font-medium text-orange-600 hover:underline inline-flex items-center shrink-0">
          {linkLabel} <ArrowRight className="ml-1 h-3.5 w-3.5" />
        </a>
      </Link>
    </div>
  );
}

export default function Home() {
  const [location, setLocation] = useLocation();
  const isRoot = location === "/" || location === "";
  usePageMeta({
    title: isRoot ? "Quality Home Goods & Electronics" : "Home",
    description:
      "Passmartshop – Quality home goods and electronics in Kenya. Featured products, flash sales, and fast delivery in Nairobi & Thika.",
    canonicalPath: isRoot ? "/" : "/home",
  });

  const { data: allProducts, isLoading: productsLoading } = useProductsCatalog();
  const { data: allCats, isLoading: catsLoading } = useCategoriesCatalog();
  const loading = productsLoading || catsLoading;
  const countdown = useCountdown(FLASH_SALE_END_DATE);
  const { getViewedProductIds } = useBehavior();
  const [searchDraft, setSearchDraft] = useState("");

  const categories = useMemo(() => rootCategories(allCats ?? []), [allCats]);

  const {
    bestSellers,
    newProducts,
    flashSaleProducts,
    categoryImagesById,
    categoryRows,
    recentlyViewed,
  } = useMemo(() => {
    const products = (allProducts ?? []) as CatalogProduct[];
    const catsById: Record<string, { id: string; parentId?: string | null; name?: string; slug?: string }> = {};
    for (const c of allCats ?? []) {
      catsById[String(c.id)] = {
        id: String(c.id),
        parentId: c.parentId ?? null,
        name: c.name as string | undefined,
        slug: c.slug as string | undefined,
      };
    }
    const getRootCategoryId = (categoryId: string | undefined): string | undefined => {
      if (!categoryId) return undefined;
      const cat = catsById[categoryId];
      if (!cat) return categoryId;
      if (cat.parentId == null || cat.parentId === "") return cat.id;
      return getRootCategoryId(String(cat.parentId));
    };

    const ranked = [...products].sort((a, b) => computeRankScore(b) - computeRankScore(a));
    const bySold = [...products].sort((a, b) => {
      const sa = typeof a.soldCount === "number" ? a.soldCount : 0;
      const sb = typeof b.soldCount === "number" ? b.soldCount : 0;
      if (sb !== sa) return sb - sa;
      return computeRankScore(b) - computeRankScore(a);
    });

    const toMillis = (v: unknown): number => {
      if (v == null) return 0;
      if (typeof v === "number") return v;
      if (typeof (v as { toDate?: () => Date }).toDate === "function") {
        return (v as { toDate: () => Date }).toDate().getTime();
      }
      if (typeof (v as { seconds?: number }).seconds === "number") {
        return (v as { seconds: number }).seconds * 1000;
      }
      const d = new Date(v as string);
      return Number.isNaN(d.getTime()) ? 0 : d.getTime();
    };
    const newest = [...products].sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

    const nextImages: Record<string, string> = {};
    for (const c of allCats ?? []) {
      const own = (c.image || c.imageUrl) as string | undefined;
      if (own) nextImages[c.id] = own;
    }
    for (const p of products) {
      const img = Array.isArray(p.images) ? (p.images[0] as string) : undefined;
      if (!img) continue;
      const rootId = getRootCategoryId(p.categoryId != null ? String(p.categoryId) : undefined);
      if (!rootId || nextImages[rootId]) continue;
      nextImages[rootId] = img;
    }

    const roots = rootCategories(allCats ?? []).slice(0, 4);
    const rows = roots.map((cat) => {
      const items = ranked
        .filter((p) => {
          const root = getRootCategoryId(p.categoryId != null ? String(p.categoryId) : undefined);
          return root === cat.id || String(p.categoryId) === cat.id;
        })
        .slice(0, 8);
      return { category: cat, products: items };
    }).filter((r) => r.products.length > 0);

    const viewedIds = getViewedProductIds().slice(0, 10);
    const byId = new Map(products.map((p) => [p.id, p]));
    const recent = viewedIds.map((id) => byId.get(id)).filter(Boolean) as CatalogProduct[];

    return {
      bestSellers: bySold.slice(0, 8),
      newProducts: newest.slice(0, 10),
      flashSaleProducts: products.filter((p) => p.flashSale === true).slice(0, 10),
      categoryImagesById: nextImages,
      categoryRows: rows,
      recentlyViewed: recent,
    };
  }, [allProducts, allCats, getViewedProductIds]);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchDraft.trim();
    if (!q) {
      setLocation("/shop");
      return;
    }
    setLocation(`/shop?search=${encodeURIComponent(q)}`);
  };

  return (
    <div className="min-h-screen bg-background pb-4">
      {/* Always-visible search on mobile home */}
      <section className="bg-white border-b border-gray-100 sticky top-0 z-10 md:static">
        <div className="container mx-auto px-4 py-3">
          <form onSubmit={onSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="search"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Search products…"
                className="w-full h-11 pl-9 pr-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
            </div>
            <Button type="submit" className="h-11 bg-orange-500 hover:bg-orange-600 text-white px-4">
              Search
            </Button>
          </form>
        </div>
      </section>

      {/* Categories — horizontal on phone */}
      <section className="py-4 bg-white">
        <div className="container mx-auto px-4">
          <SectionHeader title="Categories" href="/shop" />
          {loading && categories.length === 0 ? (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-20 rounded-full shrink-0" />
              ))}
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide sm:grid sm:grid-cols-4 lg:grid-cols-6 sm:overflow-visible">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={
                    category.slug
                      ? `/shop?category=${encodeURIComponent(category.slug)}`
                      : "/shop"
                  }
                >
                  <a className="flex flex-col items-center gap-1.5 w-[4.75rem] sm:w-auto shrink-0 group">
                    <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full overflow-hidden border border-gray-200 bg-gray-50 group-hover:border-orange-300 transition">
                      {categoryImagesById[String(category.id)] ? (
                        <ProgressiveImage
                          src={categoryImagesById[String(category.id)]}
                          alt={String(category.name || "")}
                          loading="lazy"
                          containerClassName="h-full w-full"
                          className="object-cover"
                        />
                      ) : (
                        <div className="h-full w-full bg-gradient-to-br from-orange-400 to-orange-600" />
                      )}
                    </div>
                    <span className="text-[11px] sm:text-xs text-center text-gray-800 font-medium line-clamp-2 leading-tight">
                      {String(category.name || "")}
                    </span>
                  </a>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Flash deals carousel */}
      {isFlashSaleActive() && flashSaleProducts.length > 0 && (
        <section className="py-5 bg-gradient-to-b from-orange-50 to-white">
          <div className="container mx-auto px-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2 min-w-0">
                <Flame className="h-6 w-6 text-orange-500 shrink-0" />
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 truncate">
                  {FLASH_SALE_TITLE}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-orange-800">
                <span className="bg-orange-500/15 px-1.5 py-0.5 rounded">{countdown.days}d</span>
                <span className="bg-orange-500/15 px-1.5 py-0.5 rounded">{countdown.hours}h</span>
                <span className="bg-orange-500/15 px-1.5 py-0.5 rounded">{countdown.minutes}m</span>
                <span className="bg-orange-500/15 px-1.5 py-0.5 rounded">{countdown.seconds}s</span>
              </div>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {flashSaleProducts.map((product) => (
                <div key={product.id} className="w-[160px] sm:w-[180px] shrink-0">
                  <ProductCard product={product} size="small" />
                </div>
              ))}
            </div>
            <div className="mt-3">
              <Link href="/flash-sale">
                <a className="text-sm font-medium text-orange-600 hover:underline">
                  View all flash deals →
                </a>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* One-line trust */}
      <section className="py-3 border-y border-gray-100 bg-slate-50">
        <div className="container mx-auto px-4">
          <p className="text-center text-xs sm:text-sm text-gray-700 leading-relaxed">
            Free delivery Nairobi &amp; Thika · Pay on delivery or M-Pesa · WhatsApp {STORE_PHONE}
          </p>
        </div>
      </section>

      {/* Recently viewed */}
      {recentlyViewed.length > 0 && (
        <section className="py-6">
          <div className="container mx-auto px-4">
            <SectionHeader title="Recently viewed" href="/shop" linkLabel="Shop" />
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {recentlyViewed.map((product) => (
                <div key={product.id} className="w-[160px] sm:w-[180px] shrink-0">
                  <ProductCard product={product} size="small" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Best sellers */}
      <section className="py-6">
        <div className="container mx-auto px-4">
          <SectionHeader title="Best sellers" href="/shop?sort=bestselling" />
          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="aspect-[3/4] w-full rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
              {bestSellers.map((product) => (
                <div key={product.id} className="min-w-0">
                  <ProductCard product={product} size="small" />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* New arrivals carousel */}
      <section className="py-6 bg-slate-50">
        <div className="container mx-auto px-4">
          <SectionHeader title="New arrivals" href="/shop?sort=newest" />
          {loading ? (
            <div className="flex gap-3 overflow-x-auto">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-56 w-40 shrink-0 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {newProducts.map((product) => (
                <div key={product.id} className="w-[160px] sm:w-[180px] shrink-0">
                  <ProductCard product={product} size="small" />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Category rows */}
      {categoryRows.map(({ category, products }) => (
        <section key={category.id} className="py-6">
          <div className="container mx-auto px-4">
            <SectionHeader
              title={String(category.name || "Shop")}
              href={
                category.slug
                  ? `/shop?category=${encodeURIComponent(category.slug)}`
                  : "/shop"
              }
            />
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {products.map((product) => (
                <div key={product.id} className="w-[160px] sm:w-[180px] shrink-0">
                  <ProductCard product={product} size="small" />
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* WhatsApp CTA */}
      <section className="py-10 bg-gradient-to-r from-orange-500 to-orange-600 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-xl md:text-2xl font-bold mb-2">Deals &amp; help on WhatsApp</h2>
          <p className="text-sm md:text-base mb-5 max-w-lg mx-auto text-white/95">
            Stock checks, delivery updates, and offers — message us anytime Mon–Sat 8am–8pm.
          </p>
          <a
            href={`https://wa.me/${STORE_PHONE_E164.replace(/\D/g, "")}?text=${encodeURIComponent("Hi Passmartshop — I'd like to know about current offers.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex"
          >
            <Button className="bg-white text-orange-600 hover:bg-gray-100 h-11 px-6">
              Chat on WhatsApp · {STORE_PHONE}
            </Button>
          </a>
        </div>
      </section>
    </div>
  );
}
