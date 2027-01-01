import { Link } from "wouter";
import { Zap } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import Countdown from "@/components/store/Countdown";
import { useStore } from "@/contexts/SettingsContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useShopData } from "@/hooks/useShopData";

export default function FlashSale() {
  const { settings, flashOn } = useStore();
  const shop = useShopData();
  const deals = shop.pick("flash", { limit: 200 });
  const more = shop.pick("offers", { limit: 60 }).filter((p) => !deals.includes(p)).slice(0, 15);
  usePageMeta({ title: settings.flash.title, description: `${settings.flash.text} at ${settings.shop.name}.`, canonicalPath: "/flash-sale" });
  const grid = "grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-4 lg:grid-cols-5";

  return (
    <div className="container py-3 md:py-6">
      <div className="flex flex-col gap-5 rounded-3xl bg-gradient-to-r from-orange-500 to-orange-700 p-6 text-white md:flex-row md:items-center md:justify-between md:p-10">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-white sm:text-3xl md:text-5xl"><Zap className="h-8 w-8 fill-white md:h-11 md:w-11" />{settings.flash.title}</h1>
          <p className="mt-1 text-white/90 md:text-lg">{flashOn ? settings.flash.text : "This sale has ended. Here are our best offers."}</p>
        </div>
        {flashOn && settings.flash.end && <div><span className="mb-1.5 block text-sm text-white/90">Ends in</span><Countdown end={settings.flash.end} /></div>}
      </div>
      {shop.loading ? <div className={`mt-6 ${grid}`}>{[...Array(5)].map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-stone-200" />)}</div> : deals.length > 0 && <div className={`mt-6 ${grid}`}>{deals.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
      {more.length > 0 && <><h2 className="mb-4 mt-10 text-xl font-bold tracking-tight sm:text-xl md:text-2xl">More offers</h2><div className={grid}>{more.map((p) => <ProductCard key={p.id} product={p} />)}</div></>}
      <div className="mt-8 text-center"><Link href="/shop" className="inline-flex h-12 items-center rounded-xl border border-orange-600 px-8 text-sm font-semibold text-orange-700 hover:bg-orange-50">See all products</Link></div>
    </div>
  );
}
