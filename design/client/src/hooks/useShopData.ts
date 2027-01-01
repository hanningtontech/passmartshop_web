import { useMemo } from "react";
import { CatalogCategory, CatalogProduct, computeRankScore, useCategoriesCatalog, useProductsCatalog } from "@/hooks/useCatalog";
import { useStore } from "@/contexts/SettingsContext";
import { getPricing } from "@/lib/pricing";
import type { ProductWithVariants, Variant } from "@/lib/productUtils";

export type ShopProduct = ProductWithVariants & {
  id: string;
  name: string;
  categoryId?: string;
  tags?: string[];
  hidden?: boolean;
  featured?: boolean;
  isNew?: boolean;
  inStock?: boolean;
  soldCount?: number;
  rating?: number;
  reviewCount?: number;
  flashSale?: boolean;
  flashSalePrice?: number | string | null;
  shortDescription?: string;
  specifications?: Record<string, unknown>;
  createdAt?: unknown;
  subProducts?: Variant[];
};

export type ShopCategory = CatalogCategory & { name: string; slug: string; count: number; picture: string };

/** Pieces left, or null when the shop does not count this product. */
export function stockLeft(p: { stockQuantity?: unknown; stockCount?: unknown }): number | null {
  const raw = p.stockQuantity ?? p.stockCount;
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
export const isAvailable = (p: ShopProduct) =>
  p.inStock !== false && (p.subProducts?.length ? p.subProducts.some((v) => stockLeft(v) !== 0) : stockLeft(p as never) !== 0);

export function millis(v: unknown): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  const t = v as { toMillis?: () => number; seconds?: number };
  if (typeof t.toMillis === "function") return t.toMillis();
  if (typeof t.seconds === "number") return t.seconds * 1000;
  const d = new Date(v as string).getTime();
  return Number.isNaN(d) ? 0 : d;
}

/** "TC 14-Piece Original Nonstick Cookware Set (Sufuria Collection)" → the part people read. */
export function shortName(name: string, max = 46): string {
  const first = name.trim().split(/\s+[–—|-]\s+|\s*[(,]/)[0].trim() || name.trim();
  if (first.length <= max) return first;
  const cut = first.slice(0, max + 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), 12)).trim();
}

export type ProductSource = "flash" | "newest" | "bestsellers" | "offers" | "featured" | "category" | "picked";

/** Products and categories as customers see them, in the order the owner chose. */
export function useShopData() {
  const { settings, flashOn } = useStore();
  const productsQuery = useProductsCatalog();
  const categoriesQuery = useCategoriesCatalog();
  const { hideOutOfStock, pinned } = settings.listing;

  const data = useMemo(() => {
    const cats = (categoriesQuery.data ?? []).filter((c) => c.active !== false && c.isActive !== false);
    const byId = new Map(cats.map((c) => [String(c.id), c]));
    const pathOf = (id?: string | null): CatalogCategory[] => {
      const path: CatalogCategory[] = [];
      let at = id ? byId.get(String(id)) : undefined;
      while (at && path.length < 8 && !path.includes(at)) {
        path.unshift(at);
        at = at.parentId ? byId.get(String(at.parentId)) : undefined;
      }
      return path;
    };
    const everything = (productsQuery.data ?? []) as unknown as ShopProduct[];
    const all = everything.filter((p) => p.name && p.hidden !== true && !(hideOutOfStock && !isAvailable(p)));
    const rankOfPin = new Map(pinned.map((id, i) => [id, i]));
    const ranked = [...all].sort((a, b) => {
      const gone = Number(!isAvailable(a)) - Number(!isAvailable(b));
      if (gone) return gone;
      const pa = rankOfPin.get(a.id) ?? Infinity;
      const pb = rankOfPin.get(b.id) ?? Infinity;
      if (pa !== pb) return pa - pb;
      return computeRankScore(b as unknown as CatalogProduct) - computeRankScore(a as unknown as CatalogProduct);
    });
    const count = new Map<string, number>();
    const picture = new Map<string, string>();
    for (const p of ranked) {
      for (const c of pathOf(p.categoryId)) {
        count.set(c.id, (count.get(c.id) ?? 0) + 1);
        const img = p.images?.[0] ?? p.subProducts?.[0]?.images?.[0];
        if (img && !picture.has(c.id)) picture.set(c.id, img);
      }
    }
    const withProducts: ShopCategory[] = cats
      .filter((c) => (count.get(c.id) ?? 0) > 0)
      .map((c) => ({ ...c, name: String(c.name ?? c.id), slug: String(c.slug ?? c.id), count: count.get(c.id) ?? 0, picture: String(c.image || c.imageUrl || picture.get(c.id) || "") }));
    const roots = withProducts
      .filter((c) => !c.parentId)
      .sort((a, b) => b.count - a.count || Number(a.displayOrder ?? 999) - Number(b.displayOrder ?? 999));
    const children = (id: string) => withProducts.filter((c) => String(c.parentId ?? "") === id).sort((a, b) => b.count - a.count);
    const inCategory = (p: ShopProduct, id: string) => pathOf(p.categoryId).some((c) => c.id === id);
    return { all, ranked, byProductId: new Map(all.map((p) => [p.id, p])), roots, withProducts, children, pathOf, inCategory };
  }, [productsQuery.data, categoriesQuery.data, hideOutOfStock, pinned]);

  const pick = (source: ProductSource, opts: { categoryId?: string; ids?: string[]; limit?: number } = {}): ShopProduct[] => {
    const limit = opts.limit ?? 10;
    const offOf = (p: ShopProduct) => getPricing(p, null, flashOn).off;
    switch (source) {
      case "picked":
        return (opts.ids ?? []).map((id) => data.byProductId.get(id)).filter((p): p is ShopProduct => Boolean(p)).slice(0, limit);
      case "category":
        return data.ranked.filter((p) => opts.categoryId && data.inCategory(p, opts.categoryId)).slice(0, limit);
      case "flash":
        return flashOn ? data.ranked.filter((p) => getPricing(p, null, true).flash).slice(0, limit) : [];
      case "newest":
        return data.all.filter(isAvailable).sort((a, b) => millis(b.createdAt) - millis(a.createdAt)).slice(0, limit);
      case "offers":
        return data.ranked.filter((p) => offOf(p) > 0).sort((a, b) => offOf(b) - offOf(a)).slice(0, limit);
      case "featured":
        return data.ranked.filter((p) => p.featured).slice(0, limit);
      default:
        return data.ranked.filter(isAvailable).sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0)).slice(0, limit);
    }
  };

  return {
    ...data,
    pick,
    loading: productsQuery.isLoading || categoriesQuery.isLoading,
    failed: productsQuery.isError || categoriesQuery.isError,
    retry: () => {
      void productsQuery.refetch();
      void categoriesQuery.refetch();
    },
  };
}
