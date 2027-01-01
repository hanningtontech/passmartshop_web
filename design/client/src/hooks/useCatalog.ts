import { useQuery } from "@tanstack/react-query";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

export type CatalogProduct = Record<string, unknown> & { id: string };
export type CatalogCategory = Record<string, unknown> & {
  id: string;
  name?: string;
  slug?: string;
  parentId?: string | null;
  displayOrder?: number;
  active?: boolean;
  isActive?: boolean;
  image?: string;
  imageUrl?: string;
};

const STALE_MS = 5 * 60 * 1000;

async function fetchProducts(): Promise<CatalogProduct[]> {
  const snap = await getDocs(collection(db, "products"));
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

async function fetchCategories(): Promise<CatalogCategory[]> {
  const snap = await getDocs(collection(db, "categories"));
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as CatalogCategory[];
}

/** One shared products fetch for header, home, shop, flash strip, tags. */
export function useProductsCatalog() {
  return useQuery({
    queryKey: ["catalog", "products"],
    queryFn: fetchProducts,
    staleTime: STALE_MS,
  });
}

/** One shared categories fetch. */
export function useCategoriesCatalog() {
  return useQuery({
    queryKey: ["catalog", "categories"],
    queryFn: fetchCategories,
    staleTime: STALE_MS,
  });
}

const NO_RATINGS = new Map<string, { average: number; count: number }>();

/** Stars from the reviews customers really wrote. */
export function useRatings() {
  return (
    useQuery({
      queryKey: ["catalog", "ratings"],
      queryFn: async () => {
        const sums = new Map<string, { sum: number; count: number }>();
        (await getDocs(collection(db, "reviews"))).forEach((d) => {
          const { productId, rating } = d.data();
          const n = Number(rating);
          if (!productId || !(n > 0)) return;
          const at = sums.get(productId) ?? { sum: 0, count: 0 };
          sums.set(productId, { sum: at.sum + n, count: at.count + 1 });
        });
        return new Map(Array.from(sums, ([id, { sum, count }]) => [id, { average: sum / count, count }]));
      },
      staleTime: STALE_MS,
      retry: false,
    }).data ?? NO_RATINGS
  );
}

export function rootCategories(all: CatalogCategory[]): CatalogCategory[] {
  return all
    .filter(
      (c) =>
        c.active !== false &&
        (c.isActive === undefined || c.isActive !== false) &&
        (c.parentId === null || c.parentId === undefined)
    )
    .sort(
      (a, b) =>
        (Number(a.displayOrder) ?? 999) - (Number(b.displayOrder) ?? 999)
    );
}

/** Client-side ranking until admin writes rankScore on products. */
export function computeRankScore(p: CatalogProduct, now = Date.now()): number {
  const sold = typeof p.soldCount === "number" ? p.soldCount : 0;
  const views = typeof p.viewCount === "number" ? p.viewCount : 0;
  const inStock = p.inStock !== false && (typeof p.stock !== "number" || p.stock > 0);
  const onSale =
    p.flashSale === true ||
    (p.compareAtPrice != null &&
      Number(p.compareAtPrice) > Number(p.price ?? p.basePrice ?? 0));
  const pinned = p.pinned === true || p.featured === true;

  let createdMs = 0;
  const created = p.createdAt as
    | { toDate?: () => Date; seconds?: number }
    | string
    | number
    | undefined;
  if (created && typeof (created as { toDate?: () => Date }).toDate === "function") {
    createdMs = (created as { toDate: () => Date }).toDate().getTime();
  } else if (created && typeof (created as { seconds?: number }).seconds === "number") {
    createdMs = (created as { seconds: number }).seconds * 1000;
  } else if (created) {
    const d = new Date(created as string | number);
    createdMs = Number.isNaN(d.getTime()) ? 0 : d.getTime();
  }
  const isNew =
    p.isNew === true ||
    (createdMs > 0 && now - createdMs <= 14 * 24 * 60 * 60 * 1000);

  let score =
    3 * sold +
    (2 * views) / 100 +
    (isNew ? 15 : 0) +
    (onSale ? 10 : 0) +
    (pinned ? 20 : 0);
  if (!inStock) score -= 1000;
  if (typeof p.rankScore === "number") return p.rankScore as number;
  return score;
}
