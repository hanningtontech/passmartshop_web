import { useState, useEffect, useMemo, useRef } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { ChevronRight, Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { INLINE_SHOP_BANNER } from "@/config/promotions";
import { usePageMeta } from "@/hooks/usePageMeta";
import {
  computeRankScore,
  rootCategories,
  useCategoriesCatalog,
  useProductsCatalog,
} from "@/hooks/useCatalog";

const SORT_OPTIONS = [
  { value: "recommended", label: "Recommended" },
  { value: "bestselling", label: "Best selling" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low → High" },
  { value: "price_desc", label: "Price: High → Low" },
  { value: "discount", label: "Biggest discount" },
] as const;

type SortBy = (typeof SORT_OPTIONS)[number]["value"];

const PRODUCT_GRID =
  "grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4";

export default function Shop() {
  const [location, setLocation] = useLocation();
  const searchString = useSearch();
  // Prefer self-canonical on `/` — pointing `/` at `/shop` makes Google treat the homepage as a Soft 404.
  const isHomePath = location === "/" || location === "";
  usePageMeta({
    title: isHomePath ? "Quality Home Goods & Electronics" : "Shop",
    description: isHomePath
      ? "Passmartshop – Your trusted online store for quality home goods and electronics in Kenya. Free delivery in Nairobi & Thika. Shop now."
      : "Browse quality home goods and electronics at Passmartshop. Free delivery in Nairobi & Thika. Filter by category and find the best deals.",
    canonicalPath: isHomePath ? "/" : "/shop",
  });
  const [filters, setFilters] = useState({
    categoryId: undefined as string | undefined,
    search: "",
    minPrice: undefined as number | undefined,
    maxPrice: undefined as number | undefined,
    sortBy: "recommended" as SortBy,
    inStockOnly: false,
    isNewOnly: false,
    onSaleOnly: false,
  });

  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const {
    data: catalogProducts,
    isLoading: productsLoading,
    isError: productsError,
    error: productsErr,
    refetch: refetchProducts,
  } = useProductsCatalog();
  const {
    data: catalogCategories,
    isLoading: catsLoading,
    isError: catsError,
    error: catsErr,
    refetch: refetchCategories,
  } = useCategoriesCatalog();

  const loading = productsLoading || catsLoading;
  const loadError =
    productsError || catsError
      ? (productsErr as Error)?.message ||
        (catsErr as Error)?.message ||
        "Failed to load products"
      : null;

  const allProducts = catalogProducts ?? [];
  const categories = useMemo(
    () => rootCategories(catalogCategories ?? []),
    [catalogCategories]
  );
  const allCategoriesById = useMemo(() => {
    const byId: Record<
      string,
      { id: string; name: string; parentId?: string | null }
    > = {};
    for (const c of catalogCategories ?? []) {
      byId[c.id] = { id: c.id, name: (c.name as string) || "", parentId: c.parentId };
    }
    return byId;
  }, [catalogCategories]);

  // Derived pricing helper to keep filtering & sorting consistent with ProductCard
  const getProductPrice = (product: any) => {
    if (typeof product.price === "number") return product.price;
    if (product.basePrice) {
      const parsed = parseFloat(product.basePrice);
      return Number.isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  };

  // Apply URL params (?category=&search=&sort=&page=&…) once categories are ready
  useEffect(() => {
    const params = new URLSearchParams(searchString || "");
    if (params.get("focus") === "search") {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
    const categorySlug = params.get("category");
    const searchParam = params.get("search") ?? "";
    const sortParam = params.get("sort");
    const pageParam = params.get("page");
    const minPriceParam = params.get("minPrice");
    const maxPriceParam = params.get("maxPrice");
    const inStockParam = params.get("inStock");
    const isNewParam = params.get("new");
    const onSaleParam = params.get("sale");

    const validSort = SORT_OPTIONS.some((o) => o.value === sortParam)
      ? (sortParam as typeof filters.sortBy)
      : undefined;

    setFilters((prev) => {
      let categoryId = prev.categoryId;
      if (categories.length > 0) {
        if (categorySlug) {
          const bySlug = categories.find(
            (c: any) => (c.slug || c.id) === categorySlug
          );
          categoryId = bySlug?.id;
        } else {
          categoryId = undefined;
        }
      }
      return {
        ...prev,
        categoryId,
        search: searchParam,
        sortBy: validSort ?? "recommended",
        minPrice:
          minPriceParam != null && minPriceParam !== ""
            ? parseInt(minPriceParam, 10) || undefined
            : undefined,
        maxPrice:
          maxPriceParam != null && maxPriceParam !== ""
            ? parseInt(maxPriceParam, 10) || undefined
            : undefined,
        inStockOnly: inStockParam === "1",
        isNewOnly: isNewParam === "1",
        onSaleOnly: onSaleParam === "1",
      };
    });

    if (pageParam != null && pageParam !== "") {
      const p = Math.max(0, (parseInt(pageParam, 10) || 1) - 1);
      setPage(p);
    } else {
      setPage(0);
    }
  }, [categories, searchString]);

  const buildShopSearch = (next: {
    filters: typeof filters;
    page: number;
  }) => {
    const params = new URLSearchParams();
    const { filters: f, page: p } = next;
    if (f.search.trim()) params.set("search", f.search.trim());
    if (f.categoryId) {
      const cat = categories.find((c: any) => c.id === f.categoryId);
      params.set("category", (cat?.slug || cat?.id || f.categoryId) as string);
    }
    if (f.sortBy && f.sortBy !== "recommended") params.set("sort", f.sortBy);
    if (f.minPrice != null) params.set("minPrice", String(f.minPrice));
    if (f.maxPrice != null) params.set("maxPrice", String(f.maxPrice));
    if (f.inStockOnly) params.set("inStock", "1");
    if (f.isNewOnly) params.set("new", "1");
    if (f.onSaleOnly) params.set("sale", "1");
    if (p > 0) params.set("page", String(p + 1));
    const qs = params.toString();
    const base = isHomePath ? "/" : "/shop";
    return qs ? `${base}?${qs}` : base;
  };

  const pushShopUrl = (nextFilters: typeof filters, nextPage: number) => {
    const href = buildShopSearch({ filters: nextFilters, page: nextPage });
    const current = `${location}${searchString ? `?${searchString.replace(/^\?/, "")}` : ""}`;
    // Normalize comparison
    const currentPath = `${location.split("?")[0]}${searchString ? `?${searchString.replace(/^\?/, "")}` : ""}`;
    if (href !== currentPath && href !== current) {
      setLocation(href);
    }
  };

  const handleFilterChange = (key: string, value: any) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    setPage(0);
    pushShopUrl(next, 0);
  };

  const handleResetFilters = () => {
    const next = {
      categoryId: undefined as string | undefined,
      search: "",
      minPrice: undefined as number | undefined,
      maxPrice: undefined as number | undefined,
      sortBy: "recommended" as const,
      inStockOnly: false,
      isNewOnly: false,
      onSaleOnly: false,
    };
    setFilters(next);
    setPage(0);
    pushShopUrl(next, 0);
  };

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    pushShopUrl(filters, nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    }
  };

  // Build category path (root → … → leaf) for search: categories as search tags (SHOP_UPDATE_GUIDE)
  const getCategoryPathNames = (categoryId: string | undefined): string[] => {
    if (!categoryId || !allCategoriesById[categoryId]) return [];
    const cat = allCategoriesById[categoryId];
    const parentPath =
      cat.parentId != null ? getCategoryPathNames(cat.parentId) : [];
    return [...parentPath, cat.name];
  };

  // Root category id for a given category (walk up parentId); so products in subcategories still match when root is selected
  const getRootCategoryId = (categoryId: string | undefined): string | undefined => {
    if (!categoryId || !allCategoriesById[categoryId]) return undefined;
    const cat = allCategoriesById[categoryId];
    if (cat.parentId == null || cat.parentId === "") return cat.id;
    return getRootCategoryId(cat.parentId);
  };

  const getProductSearchText = (product: any): string => {
    const name = (product.name || "").toString();
    const description = (product.description || "").toString().replace(/\s+/g, " ");
    const tags = Array.isArray(product.tags) ? product.tags.join(" ") : "";
    const categoryPath = getCategoryPathNames(
      product.categoryId != null ? String(product.categoryId) : undefined
    ).join(" ");
    return [name, description, tags, categoryPath].filter(Boolean).join(" ").toLowerCase();
  };

  // Apply filters, sorting and pagination on the loaded products
  // Show up to 50 products per page before navigating to the next page
  const pageSize = 50;

  const filteredAndSorted = allProducts
    .filter((product) => {
      // Category filter: show product if it's in the selected category OR in any subcategory under it
      if (filters.categoryId) {
        const productCategoryId =
          product.categoryId !== undefined && product.categoryId !== null
            ? String(product.categoryId)
            : undefined;
        const productRootId = getRootCategoryId(productCategoryId);
        if (productRootId !== filters.categoryId && productCategoryId !== filters.categoryId) {
          return false;
        }
      }

      // Search: name, description, tags, category name/path (SHOP_UPDATE_GUIDE)
      if (filters.search.trim()) {
        const query = filters.search.toLowerCase().trim();
        const searchText = getProductSearchText(product);
        const terms = query.split(/\s+/).filter(Boolean);
        const matches = terms.every((term) => searchText.includes(term));
        if (!matches) return false;
      }

      // Price range filter – only when user has set min/max (no default; products above 10000 show until user filters)
      const price = getProductPrice(product);
      if (filters.minPrice != null && price < filters.minPrice) {
        return false;
      }
      if (filters.maxPrice != null && price > filters.maxPrice) {
        return false;
      }

      if (filters.inStockOnly && !product.inStock) return false;
      if (filters.isNewOnly && !product.isNew) return false;
      if (filters.onSaleOnly) {
        const compare = product.compareAtPrice ?? (product.originalPrice ? parseFloat(product.originalPrice) : null);
        if (compare == null || getProductPrice(product) >= Number(compare)) return false;
      }

      return true;
    })
    .sort((a, b) => {
      const priceA = getProductPrice(a);
      const priceB = getProductPrice(b);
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
      const discountOf = (p: any) => {
        const compare =
          p.compareAtPrice ??
          (p.originalPrice ? parseFloat(p.originalPrice) : null);
        if (compare == null) return 0;
        const price = getProductPrice(p);
        if (Number(compare) <= price) return 0;
        return (Number(compare) - price) / Number(compare);
      };

      if (filters.sortBy === "price_asc") return priceA - priceB;
      if (filters.sortBy === "price_desc") return priceB - priceA;
      if (filters.sortBy === "bestselling") {
        const soldA = typeof a.soldCount === "number" ? a.soldCount : 0;
        const soldB = typeof b.soldCount === "number" ? b.soldCount : 0;
        return soldB - soldA;
      }
      if (filters.sortBy === "discount") {
        return discountOf(b) - discountOf(a);
      }
      if (filters.sortBy === "newest") {
        return toMillis(b.createdAt) - toMillis(a.createdAt);
      }
      // recommended (default): rankScore, in-stock first via score penalty
      return computeRankScore(b) - computeRankScore(a);
    });

  const totalProducts = filteredAndSorted.length;
  const paginatedProducts = filteredAndSorted.slice(
    page * pageSize,
    (page + 1) * pageSize
  );
  const hasNextPage = (page + 1) * pageSize < totalProducts;

  return (
    <div className="min-h-screen bg-background">
      {loadError && (
        <div className="container mx-auto px-4 py-4">
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="font-medium">We couldn&apos;t load products</p>
              <p className="text-sm mt-1">Check your connection and try again.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 border-amber-300"
              onClick={() => {
                void refetchProducts();
                void refetchCategories();
              }}
            >
              Retry
            </Button>
          </div>
        </div>
      )}

      <div className="container mx-auto px-4 py-12">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {filters.categoryId
            ? categories.find((c: any) => c.id === filters.categoryId)?.name ?? "Shop"
            : isHomePath
              ? "Passmartshop – Quality Home Goods & Electronics in Kenya"
              : "Shop Home Goods & Electronics"}
        </h1>
        {!filters.categoryId && (
          <p className="text-gray-600 mb-4 max-w-3xl">
            Browse quality home goods and electronics at Passmartshop. Free delivery in Nairobi & Thika.
            Find kitchen appliances, TVs, phones, and everyday essentials at fair prices — with easy checkout and order tracking.
          </p>
        )}
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1 text-sm text-gray-600 mb-4" aria-label="Breadcrumb">
          <Link href="/">
            <a className="hover:text-orange-600 transition">Home</a>
          </Link>
          <ChevronRight className="h-4 w-4 text-gray-400" />
          <span className="text-gray-900 font-medium">
            {filters.categoryId
              ? categories.find((c: any) => c.id === filters.categoryId)?.name ?? "Shop"
              : "Shop"}
          </span>
        </nav>

        {/* Results count — avoid “0 results” empty-search Soft 404 signal while loading */}
        <p className="text-gray-600 mb-6">
          {loading
            ? "Loading products…"
            : filters.search.trim()
              ? `Showing ${totalProducts} results for "${filters.search}"`
              : totalProducts > 0
                ? `Showing ${totalProducts} products`
                : "Explore our catalog of home goods and electronics below."}
        </p>

        <div className="flex gap-6 lg:gap-8">
          {/* Desktop filters */}
          <aside className="hidden md:block w-64 flex-shrink-0">
            <div className="bg-white p-5 rounded-xl border border-gray-200 sticky top-24">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-bold text-gray-900">Filters</h3>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full mb-5"
                onClick={handleResetFilters}
              >
                Clear all
              </Button>

              <div className="mb-5">
                <label className="block text-sm font-semibold mb-2">Search</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={filters.search}
                    onChange={(e) => handleFilterChange("search", e.target.value)}
                    className="w-full px-3 py-2 pr-9 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                  {filters.search.trim() && (
                    <button
                      type="button"
                      onClick={() => handleFilterChange("search", "")}
                      className="absolute inset-y-0 right-2 flex items-center text-gray-400 hover:text-gray-600"
                      aria-label="Clear search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mb-5">
                <label className="block text-sm font-semibold mb-2">Category</label>
                <select
                  value={filters.categoryId || ""}
                  onChange={(e) =>
                    handleFilterChange(
                      "categoryId",
                      e.target.value ? e.target.value : undefined
                    )
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-5">
                <label className="block text-sm font-semibold mb-2">Price range</label>
                <div className="space-y-2">
                  <div>
                    <label className="text-xs text-gray-500">Min</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="Any"
                      value={filters.minPrice ?? ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === "") {
                          handleFilterChange("minPrice", undefined);
                        } else {
                          const n = parseInt(v, 10);
                          handleFilterChange("minPrice", Number.isNaN(n) ? undefined : n);
                        }
                      }}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Max</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="Any"
                      value={filters.maxPrice ?? ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === "") {
                          handleFilterChange("maxPrice", undefined);
                        } else {
                          const n = parseInt(v, 10);
                          handleFilterChange("maxPrice", Number.isNaN(n) ? undefined : n);
                        }
                      }}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 mb-5">
                {(
                  [
                    ["inStockOnly", "In stock only"] as const,
                    ["isNewOnly", "New arrivals only"] as const,
                    ["onSaleOnly", "On sale only"] as const,
                  ]
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-sm font-medium text-gray-800">{label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={filters[key]}
                      onClick={() => handleFilterChange(key, !filters[key])}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 ${
                        filters[key] ? "bg-orange-500" : "bg-gray-200"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition ${
                          filters[key] ? "translate-x-5" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </label>
                ))}
              </div>

              <Button variant="outline" className="w-full" onClick={handleResetFilters}>
                Reset filters
              </Button>
            </div>
          </aside>

          {/* Mobile filter sheet */}
          <Sheet open={showFilters} onOpenChange={setShowFilters}>
            <SheetContent side="left" className="w-[88vw] max-w-sm p-0 overflow-y-auto">
              <SheetHeader className="px-5 pt-5 pb-3 border-b border-gray-100">
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
              <div className="p-5 space-y-5">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    handleResetFilters();
                  }}
                >
                  Clear all
                </Button>
                <div>
                  <label className="block text-sm font-semibold mb-2">Search</label>
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={filters.search}
                    onChange={(e) => handleFilterChange("search", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Category</label>
                  <select
                    value={filters.categoryId || ""}
                    onChange={(e) =>
                      handleFilterChange(
                        "categoryId",
                        e.target.value ? e.target.value : undefined
                      )
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-500">Min price</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="Any"
                      value={filters.minPrice ?? ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        handleFilterChange(
                          "minPrice",
                          v === "" ? undefined : parseInt(v, 10) || undefined
                        );
                      }}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Max price</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="Any"
                      value={filters.maxPrice ?? ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        handleFilterChange(
                          "maxPrice",
                          v === "" ? undefined : parseInt(v, 10) || undefined
                        );
                      }}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                    />
                  </div>
                </div>
                {(
                  [
                    ["inStockOnly", "In stock only"] as const,
                    ["isNewOnly", "New arrivals"] as const,
                    ["onSaleOnly", "On sale"] as const,
                  ]
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-sm font-medium">{label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={filters[key]}
                      onClick={() => handleFilterChange(key, !filters[key])}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full border-2 border-transparent transition-colors ${
                        filters[key] ? "bg-orange-500" : "bg-gray-200"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                          filters[key] ? "translate-x-5" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </label>
                ))}
                <Button
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white"
                  onClick={() => setShowFilters(false)}
                >
                  Show results
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          <div className="flex-1 min-w-0">
            <div className="md:hidden mb-3">
              <input
                ref={searchInputRef}
                type="search"
                placeholder="Search products…"
                value={filters.search}
                onChange={(e) => handleFilterChange("search", e.target.value)}
                className="w-full h-11 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3 mb-4 md:mb-6">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(true)}
                className="md:hidden"
              >
                <Filter className="h-4 w-4 mr-2" />
                Filters
              </Button>
              <div className="flex flex-1 min-w-0 items-center gap-2 overflow-x-auto scrollbar-hide">
                <span className="text-xs text-gray-500 shrink-0 md:hidden">Sort</span>
                <select
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange("sortBy", e.target.value)}
                  className="md:hidden h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm text-gray-800"
                  aria-label="Sort products"
                >
                  {SORT_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <div className="hidden md:flex flex-wrap gap-1 border-b border-gray-200 w-full">
                  {SORT_OPTIONS.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleFilterChange("sortBy", value)}
                      className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px transition whitespace-nowrap ${
                        filters.sortBy === value
                          ? "border-orange-500 text-orange-600"
                          : "border-transparent text-gray-600 hover:text-orange-600"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {loading ? (
              <div className={PRODUCT_GRID}>
                {[...Array(8)].map((_, i) => (
                  <Skeleton key={i} className="h-80 w-full min-w-0 rounded-xl" />
                ))}
              </div>
            ) : totalProducts > 0 ? (
              <>
                <div className={PRODUCT_GRID}>
                  {paginatedProducts.slice(0, 8).map((product: any) => (
                    <div key={product.id} className="min-w-0">
                      <ProductCard product={product} size="small" />
                    </div>
                  ))}
                </div>
                {INLINE_SHOP_BANNER.enabled && paginatedProducts.length > 8 && (
                  <div className="my-6">
                    <Link href={INLINE_SHOP_BANNER.ctaLink}>
                      <a
                        className={`block rounded-xl bg-gradient-to-r ${INLINE_SHOP_BANNER.backgroundColor} p-6 text-white text-center`}
                      >
                        <h3 className="text-xl font-bold mb-1">
                          {INLINE_SHOP_BANNER.headline}
                        </h3>
                        <p className="text-white/90 text-sm mb-4">
                          {INLINE_SHOP_BANNER.subtext}
                        </p>
                        <span className="inline-block bg-white text-orange-600 font-semibold px-4 py-2 rounded-lg hover:bg-gray-100 transition">
                          {INLINE_SHOP_BANNER.ctaText}
                        </span>
                      </a>
                    </Link>
                  </div>
                )}
                {paginatedProducts.length > 8 && (
                  <div className={`${PRODUCT_GRID} mt-6`}>
                    {paginatedProducts.slice(8).map((product: any) => (
                      <div key={product.id} className="min-w-0">
                        <ProductCard product={product} size="small" />
                      </div>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                <div className="flex justify-center gap-4 mt-12">
                  <Button
                    variant="outline"
                    onClick={() => goToPage(Math.max(0, page - 1))}
                    disabled={page === 0}
                  >
                    Previous
                  </Button>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">Page {page + 1}</span>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => goToPage(page + 1)}
                    disabled={!hasNextPage}
                  >
                    Next
                  </Button>
                </div>
              </>
            ) : (
              <div className="py-8 max-w-2xl">
                <p className="text-gray-800 text-lg font-medium mb-2">
                  Products are updating — check back shortly
                </p>
                <p className="text-gray-600 mb-4">
                  Passmartshop stocks home appliances, electronics, and everyday essentials with free delivery in Nairobi and Thika.
                  Visit{" "}
                  <Link href="/about">
                    <a className="text-orange-600 hover:underline">About</a>
                  </Link>{" "}
                  or{" "}
                  <Link href="/contact">
                    <a className="text-orange-600 hover:underline">Contact</a>
                  </Link>{" "}
                  if you need help finding something specific.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
