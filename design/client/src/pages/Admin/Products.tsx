import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { deleteDoc, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { ExternalLink, Image, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Link, useSearch } from "wouter";
import AdminLayout, { PageTitle } from "@/components/AdminLayout";
import Picture from "@/components/store/Picture";
import { useProductsCatalog } from "@/hooks/useCatalog";
import { isAvailable, ShopProduct, useShopData } from "@/hooks/useShopData";
import { db } from "@/lib/firebase";
import { formatCurrency } from "@/lib/imageUtils";
import { getPricing } from "@/lib/pricing";
import { getThumbnail } from "@/lib/productUtils";
import { input, primary } from "./studio/fields";

const PAGE = 40;

export default function Products() {
  const query = new URLSearchParams(useSearch());
  const cache = useQueryClient();
  const catalog = useProductsCatalog();
  const shop = useShopData();
  const [q, setQ] = useState(query.get("q") ?? "");
  const [show, setShow] = useState(query.get("show") ?? "");
  const [category, setCategory] = useState("");
  const [count, setCount] = useState(PAGE);
  const products = (catalog.data ?? []) as unknown as ShopProduct[];

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const tests: Record<string, (p: ShopProduct) => boolean> = {
      featured: (p) => Boolean(p.featured),
      flash: (p) => Boolean(p.flashSale),
      hidden: (p) => p.hidden === true,
      out: (p) => !isAvailable(p),
      noprice: (p) => getPricing(p, null, false).price <= 0,
      nopicture: (p) => !getThumbnail(p),
      nocategory: (p) => !shop.pathOf(p.categoryId).length,
    };
    return products
      .filter((p) => words.every((w) => (p.name ?? "").toLowerCase().includes(w)) && (!show || !tests[show] || tests[show](p)) && (!category || shop.inCategory(p, category)))
      .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
  }, [products, q, show, category, shop.withProducts]);

  const change = async (p: ShopProduct, patch: Record<string, unknown>, done: string) => {
    const before = cache.getQueryData(["catalog", "products"]);
    cache.setQueryData(["catalog", "products"], (old: { id: string }[] = []) => old.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
    try {
      await updateDoc(doc(db, "products", p.id), { ...patch, updatedAt: serverTimestamp() });
      toast.success(done);
    } catch {
      cache.setQueryData(["catalog", "products"], before);
      toast.error("Not saved. Check your internet and try again.");
    }
  };
  const flash = (p: ShopProduct) => {
    if (p.flashSale) return void change(p, { flashSale: false }, "Out of the flash sale");
    if (p.subProducts?.length) return void toast.error("This product has options with their own prices. Lower the option prices instead.");
    const normal = getPricing(p, null, false).price;
    const answer = window.prompt(`Flash sale price for “${p.name}”. The normal price is KSh ${formatCurrency(normal)}.`, p.flashSalePrice ? String(p.flashSalePrice) : "");
    if (answer === null) return;
    const price = Number(answer.replace(/[^\d.]/g, ""));
    if (!(price > 0) || price >= normal) return void toast.error(`Write a price below KSh ${formatCurrency(normal)}.`);
    void change(p, { flashSale: true, flashSalePrice: price }, "Added to the flash sale");
  };
  const remove = async (p: ShopProduct) => {
    if (!window.confirm(`Delete “${p.name}” for good? To take it off the shop for a while, use Hide.`)) return;
    try {
      await deleteDoc(doc(db, "products", p.id));
      cache.setQueryData(["catalog", "products"], (old: { id: string }[] = []) => old.filter((x) => x.id !== p.id));
      toast.success("Product deleted");
    } catch {
      toast.error("The product was not deleted.");
    }
  };
  const chip = (on: boolean) => `h-10 rounded-full px-3.5 text-xs font-semibold ${on ? "bg-orange-600 text-white" : "border border-stone-300 bg-white text-stone-700 hover:border-orange-500"}`;
  const icon = "flex h-10 w-10 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 hover:text-orange-700";

  return (
    <AdminLayout>
      <PageTitle title="Products"><Link href="/admin/products/add" className={primary}><Plus className="h-4 w-4" />Add a product</Link></PageTitle>
      <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_13rem_13rem]">
        <input value={q} onChange={(e) => { setQ(e.target.value); setCount(PAGE); }} placeholder="Search by name" aria-label="Search by name" className={input} />
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category" className={input}><option value="">All categories</option>{shop.withProducts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select value={show} onChange={(e) => setShow(e.target.value)} aria-label="Show" className={input}>{[["", "All products"], ["featured", "Featured"], ["flash", "In the flash sale"], ["out", "Out of stock"], ["hidden", "Hidden"], ["noprice", "No price"], ["nopicture", "No picture"], ["nocategory", "No category"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
      <span className="mb-3 block text-sm text-stone-600">{catalog.isLoading ? "Loading" : `${list.length} ${list.length === 1 ? "product" : "products"}`}</span>
      {catalog.isError && <div className="rounded-2xl bg-red-100 p-5 text-red-900">The products did not load. <button type="button" className="font-semibold underline" onClick={() => void catalog.refetch()}>Try again</button></div>}
      <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white empty:hidden">
        {list.slice(0, count).map((p) => {
          const cost = getPricing(p, null, true);
          const available = p.inStock !== false;
          return (
            <li key={p.id} className={`flex flex-col gap-3 p-3 md:px-5 xl:flex-row xl:items-center ${p.hidden ? "bg-stone-100" : ""}`}>
              <Link href={`/admin/products/${p.id}/edit`} className="flex min-w-0 flex-1 items-center gap-3">
                <Picture src={getThumbnail(p)} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-xl bg-stone-100 object-cover" />
                <span className="min-w-0"><b className="line-clamp-2 text-[15px] font-semibold leading-tight hover:text-orange-700">{p.name}</b><span className="mt-1 block text-sm"><b>{cost.price > 0 ? `${cost.from ? "From " : ""}KSh ${formatCurrency(cost.price)}` : "No price"}</b>{cost.was && <s className="ml-2 text-stone-500">{formatCurrency(cost.was)}</s>}<span className="ml-2 text-stone-600">{shop.pathOf(p.categoryId).slice(-1)[0]?.name ?? "No category"}</span></span></span>
              </Link>
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" aria-pressed={available} className={chip(available)} onClick={() => void change(p, { inStock: !available }, available ? "Marked as out of stock" : "Back in stock")}>{available ? "In stock" : "Out of stock"}</button>
                <button type="button" aria-pressed={Boolean(p.featured)} className={chip(Boolean(p.featured))} onClick={() => void change(p, { featured: !p.featured }, p.featured ? "No longer featured" : "Featured")}>Featured</button>
                <button type="button" aria-pressed={Boolean(p.flashSale)} className={chip(Boolean(p.flashSale))} onClick={() => flash(p)}>Flash sale</button>
                <button type="button" aria-pressed={p.hidden === true} className={chip(p.hidden === true)} onClick={() => void change(p, { hidden: p.hidden !== true }, p.hidden ? "Visible in the shop" : "Hidden from the shop")}>{p.hidden ? "Hidden" : "Hide"}</button>
                <span className="flex"><Link href={`/admin/products/${p.id}/edit`} className={icon} aria-label="Edit" title="Edit"><Pencil className="h-4 w-4" /></Link><Link href={`/admin/create?product=${p.id}`} className={icon} aria-label="Make an ad picture" title="Make an ad picture"><Image className="h-4 w-4" /></Link><a href={`/product/${p.id}`} target="_blank" rel="noopener" className={icon} aria-label="Open in the shop" title="Open in the shop"><ExternalLink className="h-4 w-4" /></a><button type="button" onClick={() => void remove(p)} className={`${icon} hover:text-red-700`} aria-label="Delete" title="Delete"><Trash2 className="h-4 w-4" /></button></span>
              </div>
            </li>
          );
        })}
      </ul>
      {!catalog.isLoading && !list.length && !catalog.isError && <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-stone-600">No products match.</div>}
      {list.length > count && <button type="button" onClick={() => setCount(count + PAGE)} className="mt-4 h-12 w-full rounded-xl border border-stone-300 bg-white text-sm font-semibold hover:border-orange-500">Show more</button>}
    </AdminLayout>
  );
}
