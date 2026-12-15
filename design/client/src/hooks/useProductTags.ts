import { useMemo } from "react";
import { useProductsCatalog } from "@/hooks/useCatalog";

/**
 * Unique product tags from the shared catalog cache (no extra Firestore download).
 */
export function useProductTags(): { tags: string[]; loading: boolean } {
  const { data: products, isLoading, isFetching } = useProductsCatalog();

  const tags = useMemo(() => {
    if (!products?.length) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const p of products) {
      const productTags = p.tags;
      if (!Array.isArray(productTags)) continue;
      for (const t of productTags) {
        const tag = typeof t === "string" ? t.trim() : "";
        if (tag && !seen.has(tag.toLowerCase())) {
          seen.add(tag.toLowerCase());
          list.push(tag);
        }
      }
    }
    list.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
    return list;
  }, [products]);

  return { tags, loading: isLoading || (isFetching && !products) };
}
