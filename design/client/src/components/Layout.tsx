import { ReactNode, useEffect, useState } from "react";
import { ChevronRight, Mail, MapPin, Menu, Phone, ShoppingCart, User, Zap } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import MobileBottomNav from "@/components/MobileBottomNav";
import AdSlot, { PopupAd, TopLineAds } from "@/components/store/Ads";
import Picture from "@/components/store/Picture";
import SearchBox from "@/components/store/SearchBox";
import WhatsAppIcon from "@/components/store/WhatsAppIcon";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useStore } from "@/contexts/SettingsContext";
import { useShopData } from "@/hooks/useShopData";
import { trackEvent } from "@/lib/analytics";
import { getPricing } from "@/lib/pricing";
import { resolveLink, whatsappLink } from "@/lib/storeSettings";

const HELP = [
  ["Track my order", "/track-order"],
  ["Delivery", "/shipping-policy"],
  ["Returns", "/refund-policy"],
  ["Contact us", "/contact"],
  ["About us", "/about"],
] as const;

function Messages() {
  const { settings } = useStore();
  const list = settings.header.messages.filter(Boolean);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (list.length < 2) return;
    const id = setInterval(() => setAt((n) => n + 1), 5000);
    return () => clearInterval(id);
  }, [list.length]);
  if (!list.length) return null;
  return (
    <div className="bg-orange-600 text-white">
      <div className="container flex h-8 items-center justify-center text-[13px] font-medium md:justify-between">
        <span className="truncate">{list[at % list.length]}</span>
        <span className="hidden items-center gap-5 md:flex">
          <Link href="/track-order" className="hover:underline">Track my order</Link>
          <a href={`tel:${settings.shop.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 hover:underline"><Phone className="h-3.5 w-3.5" />{settings.shop.phone}</a>
        </span>
      </div>
    </div>
  );
}

function CategoryMenu({ open, close }: { open: boolean; close: () => void }) {
  const shop = useShopData();
  const { flashOn } = useStore();
  const row = "flex min-h-11 items-center justify-between rounded-xl px-3 text-[15px] font-medium text-stone-800 hover:bg-orange-50 hover:text-orange-700";
  return (
    <Sheet open={open} onOpenChange={(v) => !v && close()}>
      <SheetContent side="left" className="w-[320px] max-w-[88vw] gap-0 p-0">
        <SheetHeader className="border-b border-stone-200 p-4"><SheetTitle>Categories</SheetTitle></SheetHeader>
        <div className="overflow-y-auto p-3 pb-10" onClick={(e) => (e.target as HTMLElement).closest("a") && close()}>
          <Link href="/shop" className={row}>All products<ChevronRight className="h-4 w-4 text-stone-400" /></Link>
          {flashOn && <Link href="/flash-sale" className={row}><span className="inline-flex items-center gap-2"><Zap className="h-4 w-4 fill-orange-500 text-orange-500" />Flash sale</span><ChevronRight className="h-4 w-4 text-stone-400" /></Link>}
          <div className="my-2 border-t border-stone-200" />
          {shop.roots.map((c) => (
            <div key={c.id} className="mb-1">
              <Link href={`/shop?category=${encodeURIComponent(c.slug)}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-orange-50">
                <Picture src={c.picture} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-lg bg-stone-100 object-cover" />
                <span className="min-w-0 flex-1 text-[15px] font-semibold leading-tight text-stone-900">{c.name}</span>
                <span className="text-xs text-stone-500">{c.count}</span>
              </Link>
              {shop.children(c.id).length > 0 && (
                <div className="ml-16 flex flex-col">
                  {shop.children(c.id).map((k) => <Link key={k.id} href={`/shop?category=${encodeURIComponent(k.slug)}`} className="flex min-h-10 items-center text-sm text-stone-600 hover:text-orange-700">{k.name}</Link>)}
                </div>
              )}
            </div>
          ))}
          <div className="my-2 border-t border-stone-200" />
          {HELP.map(([label, href]) => <Link key={href} href={href} className={row}>{label}</Link>)}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Header({ openMenu }: { openMenu: () => void }) {
  const { settings, flashOn } = useStore();
  const { totalItems } = useCart();
  const { user } = useAuth();
  const shop = useShopData();
  const [path] = useLocation();
  const icon = "relative flex h-11 items-center justify-center gap-2 rounded-xl px-2.5 text-sm font-semibold text-stone-800 hover:bg-orange-50 hover:text-orange-700";
  const bar = "flex h-11 shrink-0 items-center whitespace-nowrap border-b-2 border-transparent text-sm font-medium text-stone-700 hover:border-orange-500 hover:text-orange-700";
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white print:hidden">
      <div className="container">
        <div className="flex h-14 items-center gap-2 md:h-[72px] md:gap-5">
          <button type="button" onClick={openMenu} className="-ml-2 flex h-11 w-11 items-center justify-center rounded-xl text-stone-800 hover:bg-orange-50" aria-label="Open the menu"><Menu className="h-6 w-6" /></button>
          <Link href="/" className="flex items-center gap-2" aria-label={`${settings.shop.name}, home`}>
            <img src="/favicon.png" alt="" width={36} height={36} className="h-8 w-8 md:h-10 md:w-10" />
            <span className="text-lg font-extrabold tracking-tight text-stone-900 md:text-2xl">{settings.shop.name}</span>
          </Link>
          <SearchBox className="hidden flex-1 md:block" />
          <div className="ml-auto flex items-center md:ml-0 md:gap-1">
            <Link href="/account" className={icon} aria-label={user ? "My account" : "Sign in"}><User className="h-5.5 w-5.5" /><span className="hidden lg:inline">{user ? "Account" : "Sign in"}</span></Link>
            <Link href="/cart" className={icon} aria-label={`Cart, ${totalItems} items`}>
              <span className="relative"><ShoppingCart className="h-5.5 w-5.5" />{totalItems > 0 && <b className="absolute -right-2 -top-2 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] text-white">{totalItems > 99 ? "99+" : totalItems}</b>}</span>
              <span className="hidden lg:inline">Cart</span>
            </Link>
          </div>
        </div>
        {!/^\/(cart|checkout)/.test(path) && <SearchBox className="pb-2.5 md:hidden" />}
      </div>
      {settings.header.showCategoryBar && shop.roots.length > 0 && (
        <nav className="hidden border-t border-stone-100 md:block" aria-label="Categories">
          <div className="container flex gap-6 overflow-x-auto scrollbar-hide">
            <Link href="/shop" className={bar}>All products</Link>
            {flashOn && <Link href="/flash-sale" className={`${bar} gap-1.5 !text-orange-700`}><Zap className="h-4 w-4 fill-orange-500 text-orange-500" />{settings.flash.title}</Link>}
            {shop.roots.slice(0, 9).map((c) => <Link key={c.id} href={`/shop?category=${encodeURIComponent(c.slug)}`} className={bar}>{c.name}</Link>)}
          </div>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { settings } = useStore();
  const shop = useShopData();
  const s = settings.shop;
  const link = "inline-flex min-h-9 items-center text-sm text-stone-300 hover:text-white";
  const social = [["TikTok", s.tiktok], ["Facebook", s.facebook], ["Instagram", s.instagram]].filter(([, url]) => url);
  return (
    <footer className="mt-10 bg-stone-900 text-stone-300 md:mt-16 print:hidden">
      <div className="container grid gap-x-8 gap-y-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <div className="mb-3 flex items-center gap-2"><img src="/favicon.png" alt="" width={36} height={36} className="h-9 w-9" loading="lazy" /><b className="text-xl text-white">{s.name}</b></div>
          <p className="max-w-xs text-sm sm:text-sm text-stone-300">{s.about}</p>
          {social.length > 0 && <div className="mt-3 flex gap-4">{social.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noopener" className={`${link} underline underline-offset-4`}>{name}</a>)}</div>}
        </div>
        <div>
          <b className="mb-2 block text-white">Shop</b>
          <ul>{shop.roots.slice(0, 6).map((c) => <li key={c.id}><Link href={`/shop?category=${encodeURIComponent(c.slug)}`} className={link}>{c.name}</Link></li>)}<li><Link href="/shop" className={link}>All products</Link></li></ul>
        </div>
        <div>
          <b className="mb-2 block text-white">Help</b>
          <ul>{HELP.map(([label, href]) => <li key={href}><Link href={href} className={link}>{label}</Link></li>)}</ul>
        </div>
        <div>
          <b className="mb-2 block text-white">Visit or call</b>
          <ul className="space-y-1">
            <li><a href={`tel:${s.phone.replace(/\s/g, "")}`} className={`${link} gap-2`}><Phone className="h-4 w-4 shrink-0 text-orange-400" />{s.phone}</a></li>
            <li><a href={whatsappLink(s, `Hello ${s.name}, `)} target="_blank" rel="noopener" className={`${link} gap-2`}><WhatsAppIcon className="h-4 w-4 shrink-0 text-orange-400" />WhatsApp</a></li>
            {s.email && <li><a href={`mailto:${s.email}`} className={`${link} gap-2`}><Mail className="h-4 w-4 shrink-0 text-orange-400" />{s.email}</a></li>}
            <li className="flex gap-2 pt-1 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />{s.address}</li>
            {s.hours && <li className="pl-6 text-sm">{s.hours}</li>}
          </ul>
        </div>
      </div>
      {settings.credit.on && (
        <div className="container pb-8">
          <a href={resolveLink(settings.credit.link, s)} target="_blank" rel="noopener" onClick={() => trackEvent("credit_click")}
            className="group flex flex-col gap-3 rounded-2xl border border-stone-700 bg-stone-800 p-4 hover:border-orange-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span><b className="block text-white">{settings.credit.title}</b><span className="text-sm text-stone-300">{settings.credit.text}</span></span>
            <span className="inline-flex h-10 w-fit shrink-0 items-center gap-1 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white group-hover:bg-orange-700">{settings.credit.button}<ChevronRight className="h-4 w-4" /></span>
          </a>
        </div>
      )}
      <div className="border-t border-stone-800">
        <div className="container flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4 text-[13px] text-stone-400">
          <span>© {new Date().getFullYear()} {s.name}</span>
          <span className="flex gap-5 lg:pr-16"><Link href="/terms" className="inline-flex min-h-9 items-center hover:text-white">Terms</Link><Link href="/privacy-policy" className="inline-flex min-h-9 items-center hover:text-white">Privacy</Link></span>
        </div>
      </div>
    </footer>
  );
}

/** Keeps the prices in the cart the same as the prices in the shop. */
function useFreshCartPrices() {
  const { items, setPrice } = useCart();
  const { flashOn, ready } = useStore();
  const shop = useShopData();
  useEffect(() => {
    if (!ready) return;
    for (const item of items) {
      const product = shop.byProductId.get(String(item.id));
      if (!product) continue;
      const option = item.variantId ? product.subProducts?.find((v) => String(v.id) === String(item.variantId)) : null;
      const { price } = getPricing(product, option, flashOn);
      if (price > 0 && price !== Number(item.basePrice)) setPrice(item.id, String(price), item.variantId);
    }
  }, [items, shop.byProductId, flashOn, ready, setPrice]);
}

export default function Layout({ children }: { children: ReactNode }) {
  const [path] = useLocation();
  const [menu, setMenu] = useState(false);
  const { settings } = useStore();
  useFreshCartPrices();
  useEffect(() => void window.scrollTo({ top: 0, left: 0, behavior: "auto" }), [path]);

  const ownBar = /^\/(product\/|checkout)/.test(path) || path === "/cart";
  const shopping = !/^\/(cart|checkout|account)/.test(path);
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="print:hidden"><TopLineAds /><Messages /></div>
      <Header openMenu={() => setMenu(true)} />
      <CategoryMenu open={menu} close={() => setMenu(false)} />
      <main className="flex-1">{children}</main>
      {shopping && <AdSlot spot="before_footer" className="container mt-10 print:hidden" />}
      <Footer />
      <div className={`md:hidden print:hidden ${ownBar ? "h-20" : "h-15"} bg-stone-900`} aria-hidden />
      {!ownBar && <MobileBottomNav onCategories={() => setMenu(true)} />}
      <PopupAd />
      {settings.header.whatsappButton && !ownBar && (
        <a href={whatsappLink(settings.shop, `Hello ${settings.shop.name}, I need help with `)} target="_blank" rel="noopener" onClick={() => trackEvent("whatsapp_click", { place: "button" })}
          className="fixed bottom-19 right-3 z-30 flex h-13 w-13 items-center justify-center rounded-full bg-[#1f9d55] text-white shadow-lg hover:bg-[#178246] md:bottom-6 md:right-6 print:hidden" aria-label="Chat with us on WhatsApp"><WhatsAppIcon className="h-7 w-7" /></a>
      )}
    </div>
  );
}
