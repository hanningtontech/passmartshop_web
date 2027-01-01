import type { ShopProduct } from "@/hooks/useShopData";

/** Products that contain every word; words in the name count most. */
export function searchProducts(products: ShopProduct[], query: string, pathNames: (p: ShopProduct) => string): ShopProduct[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));
  if (!words.length) return products;
  return products
    .map((p, i) => {
      const name = p.name.toLowerCase();
      const near = `${(p.tags ?? []).join(" ")} ${pathNames(p)}`.toLowerCase();
      const far = String(p.description ?? "").toLowerCase();
      let score = 0;
      for (const w of words) {
        if (name.includes(w)) score += 10;
        else if (near.includes(w)) score += 4;
        else if (far.includes(w)) score += 1;
        else return { p, i, score: 0 };
      }
      return { p, i, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((r) => r.p);
}
