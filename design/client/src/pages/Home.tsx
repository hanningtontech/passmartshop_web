import { Fragment } from "react";
import { BadgeCheck, MapPin, RotateCcw, Truck, Wallet } from "lucide-react";
import { Link } from "wouter";
import AdSlot from "@/components/store/Ads";
import Countdown from "@/components/store/Countdown";
import Hero from "@/components/store/Hero";
import Picture from "@/components/store/Picture";
import ProductRow, { SectionTitle } from "@/components/store/ProductRow";
import WhatsAppIcon from "@/components/store/WhatsAppIcon";
import { useBehavior } from "@/contexts/BehaviorContext";
import { useStore } from "@/contexts/SettingsContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useShopData } from "@/hooks/useShopData";
import { deviceClass, HomeSection, whatsappLink } from "@/lib/storeSettings";

const TRUST_ICONS = [Truck, Wallet, MapPin, RotateCcw, BadgeCheck];

function Section({ section }: { section: HomeSection }) {
  const shop = useShopData();
  const { settings, flashOn } = useStore();
  const { getViewedProductIds } = useBehavior();
  const limit = Math.max(1, section.limit || 10);

  if (section.type === "categories") {
    const cats = shop.roots.length > 3 ? shop.roots : shop.withProducts;
    if (!cats.length) return null;
    return (
      <>
        {section.title && <SectionTitle title={section.title} />}
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide sm:-mx-6 sm:px-6 md:gap-5 lg:mx-0 lg:px-0">
          {cats.slice(0, 12).map((c) => (
            <Link key={c.id} href={`/shop?category=${encodeURIComponent(c.slug)}`} className="group w-[84px] shrink-0 text-center md:w-[124px]">
              <span className="block aspect-square overflow-hidden rounded-2xl border border-stone-200 bg-white group-hover:border-orange-400"><Picture src={c.picture} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" /></span>
              <span className="mt-1.5 line-clamp-2 block text-xs font-medium leading-tight text-stone-800 group-hover:text-orange-700 md:text-sm">{c.name}</span>
            </Link>
          ))}
        </div>
      </>
    );
  }

  if (section.type === "trust") {
    const points = settings.trust.filter((p) => p.title);
    if (!points.length) return null;
    return (
      <ul className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-3xl border border-stone-200 bg-white p-5 md:p-7 lg:grid-cols-4">
        {points.map((p, i) => {
          const Icon = TRUST_ICONS[i % TRUST_ICONS.length];
          return (
            <li key={`${p.title}${i}`} className="flex flex-col gap-2 sm:flex-row sm:gap-3">
              <Icon className="h-6 w-6 shrink-0 text-orange-600" />
              <span><b className="block text-sm text-stone-900 md:text-base">{p.title}</b><span className="block text-xs text-stone-600 md:text-sm">{p.text}</span></span>
            </li>
          );
        })}
      </ul>
    );
  }

  if (section.type === "whatsapp") {
    return (
      <a href={whatsappLink(settings.shop, `Hello ${settings.shop.name}, I need help choosing `)} target="_blank" rel="noopener" className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-green-800 p-6 text-white hover:bg-green-900 sm:flex-row sm:items-center md:px-10 md:py-8">
        <span><b className="block text-xl font-bold md:text-2xl">{section.title || "Need help choosing?"}</b><span className="mt-1 block text-sm text-green-50 md:text-base">Send us a message. {settings.shop.hours}</span></span>
        <span className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-green-800"><WhatsAppIcon />Chat on WhatsApp</span>
      </a>
    );
  }

  if (section.type === "categoryRows") {
    const rows = shop.roots.map((c) => ({ c, items: shop.pick("category", { categoryId: c.id, limit }) })).filter((r) => r.items.length >= 3).slice(0, 5);
    if (!rows.length) return null;
    return (
      <div className="space-y-9 md:space-y-12">
        {rows.map(({ c, items }) => <div key={c.id}><SectionTitle title={c.name} link={`/shop?category=${encodeURIComponent(c.slug)}`} /><ProductRow products={items} layout={section.layout} /></div>)}
      </div>
    );
  }

  const category = section.categoryId ? shop.withProducts.find((c) => c.id === section.categoryId) : undefined;
  const items =
    section.type === "flash" ? shop.pick("flash", { limit })
    : section.type === "recent" ? shop.pick("picked", { ids: getViewedProductIds(), limit })
    : section.type === "category" ? shop.pick("category", { categoryId: section.categoryId, limit })
    : section.type === "picked" ? shop.pick("picked", { ids: section.productIds, limit })
    : shop.pick(section.type, { limit });
  if (!items.length || (section.type === "recent" && items.length < 2)) return null;
  const link =
    section.type === "flash" ? "/flash-sale"
    : section.type === "newest" ? "/shop?sort=newest"
    : section.type === "offers" ? "/shop?sale=1&sort=discount"
    : section.type === "bestsellers" ? "/shop?sort=bestselling"
    : category ? `/shop?category=${encodeURIComponent(category.slug)}` : undefined;

  if (section.type === "flash") {
    return (
      <div className="rounded-3xl bg-orange-100 p-4 sm:p-6">
        <SectionTitle title={section.title || settings.flash.title} link={link}>{flashOn && settings.flash.end && <Countdown end={settings.flash.end} />}</SectionTitle>
        <ProductRow products={items} layout={section.layout} />
      </div>
    );
  }
  return (
    <>
      <SectionTitle title={section.title || category?.name || ""} link={link} />
      <ProductRow products={items} layout={section.layout} />
    </>
  );
}

export default function Home() {
  const { settings } = useStore();
  const shop = useShopData();
  usePageMeta({
    title: "Home Goods, Furniture & Electronics in Kenya",
    description: `${settings.shop.about} ${settings.delivery.insideText}.`.slice(0, 300),
    canonicalPath: "/",
  });
  const sections = settings.home.sections.filter((s) => s.on);
  const middle = Math.ceil(sections.length / 2) - 1;
  const gap = "container mt-8 md:mt-12";
  return (
    <div>
      <h1 className="sr-only">{settings.shop.name}: {settings.shop.tagline}</h1>
      <Hero />
      <AdSlot spot="home_top" className={gap} />
      {shop.failed && (
        <div className={gap}><div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">The products did not load. Check your connection.<button type="button" onClick={shop.retry} className="h-10 rounded-xl bg-amber-900 px-4 font-semibold text-white">Try again</button></div></div>
      )}
      {shop.loading ? (
        <div className={`${gap} grid grid-cols-2 gap-3 md:grid-cols-4`}>{[...Array(8)].map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-stone-200" />)}</div>
      ) : sections.map((s, i) => (
        <Fragment key={s.id}>
          <section className={`${gap} empty:hidden ${deviceClass(s.device)}`} data-section={s.id}><Section section={s} /></section>
          {i === middle && <AdSlot spot="home_middle" className={gap} />}
        </Fragment>
      ))}
      <AdSlot spot="home_bottom" className={gap} />
    </div>
  );
}
