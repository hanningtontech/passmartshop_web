import { ArrowRight, Image, Megaphone, Palette, Plus } from "lucide-react";
import { Link } from "wouter";
import AdminLayout, { PageTitle } from "@/components/AdminLayout";
import { useStore } from "@/contexts/SettingsContext";
import { useProductsCatalog } from "@/hooks/useCatalog";
import { useOrders } from "@/hooks/useOrders";
import { isAvailable, ShopProduct, useShopData } from "@/hooks/useShopData";
import { formatCurrency } from "@/lib/imageUtils";
import { getPricing } from "@/lib/pricing";
import { getThumbnail } from "@/lib/productUtils";
import { adState, kenyaTime } from "@/lib/storeSettings";
import { PaidPill, StepPill } from "./Orders";

type Issue = { text: string; href: string };

function findIssues(products: ShopProduct[], known: (id?: string) => boolean): Issue[] {
  const out: Issue[] = [];
  const say = (list: ShopProduct[], one: string, many: string, filter: string) => {
    if (list.length) out.push({ text: list.length === 1 ? `${list[0].name}: ${one}` : `${list.length} products ${many}`, href: list.length === 1 ? `/admin/products/${list[0].id}/edit` : `/admin/products?show=${filter}` });
  };
  const visible = products.filter((p) => p.hidden !== true);
  say(visible.filter((p) => getPricing(p, null, false).price <= 0), "no price", "have no price", "noprice");
  say(visible.filter((p) => !getThumbnail(p)), "no picture", "have no picture", "nopicture");
  say(visible.filter((p) => !known(p.categoryId)), "no category", "have no category", "nocategory");
  say(visible.filter((p) => !isAvailable(p)), "out of stock", "are out of stock", "out");
  say(visible.filter((p) => p.flashSale && !p.subProducts?.length && !getPricing(p, null, true).flash), "in the flash sale, but without a lower price", "are in the flash sale without a lower price", "flash");
  const names = new Map<string, ShopProduct[]>();
  for (const p of visible) { const k = (p.name ?? "").trim().toLowerCase(); names.set(k, [...(names.get(k) ?? []), p]); }
  names.forEach((same) => same.length > 1 && out.push({ text: `${same[0].name}: listed ${same.length} times`, href: `/admin/products?q=${encodeURIComponent(same[0].name)}` }));
  return out;
}

export default function Dashboard() {
  const orders = useOrders();
  const shop = useShopData();
  const all = useProductsCatalog();
  const { settings, ads, flashOn } = useStore();
  const list = orders.data ?? [];
  const open = list.filter((o) => ["pending", "processing"].includes(o.step));
  const month = list.filter((o) => o.at > Date.now() - 30 * 864e5 && o.step !== "cancelled");
  const money = list.filter((o) => o.paid === "awaiting_verification" && o.step !== "cancelled").length;
  const daysLeft = Math.ceil((kenyaTime(settings.flash.end) - Date.now()) / 864e5);
  const issues = all.data && !shop.loading ? findIssues(all.data as unknown as ShopProduct[], (id) => shop.pathOf(id).length > 0) : [];
  if (settings.flash.on && !flashOn) issues.unshift({ text: "The flash sale has ended. Set a new end date or switch it off.", href: "/admin/design" });
  const figures = [
    ["Orders to handle", String(open.length), "/admin/orders"],
    ["M-Pesa to check", String(money), "/admin/orders"],
    ["Ordered in 30 days", `KSh ${formatCurrency(month.reduce((n, o) => n + o.total, 0))}`, "/admin/orders"],
    ["Products in the shop", String(shop.all.length), "/admin/products"],
  ];
  const tool = "flex h-14 items-center gap-3 rounded-2xl border border-stone-200 bg-white px-4 text-[15px] font-semibold hover:border-orange-500 hover:text-orange-700";
  return (
    <AdminLayout>
      <PageTitle title="Overview" />
      <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-stone-200 bg-white lg:grid-cols-4">
        {figures.map(([label, value, href], i) => <Link key={label} href={href} className={`block p-4 hover:bg-orange-50 md:p-5 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""} border-stone-200`}><dt className="text-sm text-stone-600">{label}</dt><dd className="mt-1 text-xl font-bold tabular-nums md:text-2xl">{orders.isError && i < 3 ? "–" : orders.isLoading && i < 3 ? "…" : value}</dd></Link>)}
      </dl>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/products/add" className={tool}><Plus className="h-5 w-5 text-orange-600" />Add a product</Link>
        <Link href="/admin/create" className={tool}><Image className="h-5 w-5 text-orange-600" />Make a picture</Link>
        <Link href="/admin/ads" className={tool}><Megaphone className="h-5 w-5 text-orange-600" />Ads, {ads.filter((a) => adState(a) === "on").length} showing</Link>
        <Link href="/admin/design" className={tool}><Palette className="h-5 w-5 text-orange-600" />Shop design</Link>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold sm:text-lg md:text-xl">Orders to handle</h2><Link href="/admin/orders" className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-orange-700">All orders<ArrowRight className="h-4 w-4" /></Link></div>
          {orders.isError ? <div className="rounded-2xl bg-red-100 p-5 text-red-900">The orders did not load. Check your internet.</div> : open.length ? (
            <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">{open.slice(0, 8).map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-orange-50"><span className="min-w-0 flex-1 basis-40"><b className="block truncate">{o.customerName}</b><span className="line-clamp-1 text-sm text-stone-600">{o.items.map((i) => i.productName ?? i.name).join(", ")}</span></span><span className="flex gap-1.5"><StepPill step={o.step} /><PaidPill paid={o.paid} /></span><b className="whitespace-nowrap">KSh {formatCurrency(o.total)}</b></Link></li>)}</ul>
          ) : <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-stone-600">{orders.isLoading ? "Loading" : "Nothing waiting."}</div>}
        </section>
        <section>
          <h2 className="mb-3 flex min-h-10 items-center text-lg font-bold sm:text-lg md:text-xl">To fix in the shop</h2>
          {issues.length ? <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">{issues.slice(0, 10).map((i) => <li key={i.text}><Link href={i.href} className="flex items-center justify-between gap-3 p-4 text-sm hover:bg-orange-50"><span className="line-clamp-2">{i.text}</span><ArrowRight className="h-4 w-4 shrink-0 text-stone-400" /></Link></li>)}</ul> : <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-stone-600">{shop.loading ? "Loading" : "Everything looks right."}</div>}
          {flashOn && daysLeft > 0 && <span className="mt-3 block text-sm text-stone-600">The flash sale ends in {daysLeft} {daysLeft === 1 ? "day" : "days"}.</span>}
        </section>
      </div>
    </AdminLayout>
  );
}
