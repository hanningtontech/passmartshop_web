import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useLocation } from "wouter";
import Countdown from "@/components/store/Countdown";
import Picture from "@/components/store/Picture";
import ProductRow, { SectionTitle } from "@/components/store/ProductRow";
import SmartLink from "@/components/store/SmartLink";
import { useStore } from "@/contexts/SettingsContext";
import { shortName, useShopData } from "@/hooks/useShopData";
import { trackEvent } from "@/lib/analytics";
import { formatCurrency } from "@/lib/imageUtils";
import { getPricing } from "@/lib/pricing";
import { getThumbnail } from "@/lib/productUtils";
import { Ad, adProblem, adRunning, AdSpot, deviceClass, TONES } from "@/lib/storeSettings";

const clicked = (ad: Ad, spot: string) => trackEvent("ad_click", { ad_name: ad.name || ad.title || ad.id, ad_place: spot });

/** One ad. `small` is used in narrow places such as the product page and the pop-up. */
export function AdView({ ad, spot, small = false }: { ad: Ad; spot: string; small?: boolean }) {
  const { settings, flashOn } = useStore();
  const shop = useShopData();
  const tone = TONES[ad.tone];
  const product = ad.productId ? shop.byProductId.get(ad.productId) : undefined;
  const end = ad.countdown ? (ad.end ? `${ad.end}T23:59` : flashOn ? settings.flash.end : "") : "";

  if (ad.kind === "row") {
    const items = shop.pick(ad.source, { categoryId: ad.sourceCategory, ids: ad.productIds, limit: 10 });
    if (!items.length) return null;
    return (
      <div onClickCapture={() => clicked(ad, spot)}>
        {ad.title && <SectionTitle title={ad.title} link={ad.link && ad.link !== "/shop" ? ad.link : undefined}>{end && <Countdown end={end} />}</SectionTitle>}
        <ProductRow products={items} />
      </div>
    );
  }

  if (ad.kind === "picture") {
    const wide = ad.image || ad.phoneImage;
    const tall = ad.phoneImage || ad.image;
    return (
      <SmartLink to={ad.link} onClick={() => clicked(ad, spot)} className="block overflow-hidden rounded-2xl" aria-label={ad.title || ad.name || "Offer"}>
        <Picture src={wide} size={1000} alt={ad.title || ad.name} loading="lazy" className={`w-full object-cover ${ad.phoneImage && !small ? "hidden md:block" : ""} ${small && ad.phoneImage ? "hidden" : ""}`} />
        {ad.phoneImage && <Picture src={tall} size={1000} alt={ad.title || ad.name} loading="lazy" className={`w-full object-cover ${small ? "" : "md:hidden"}`} />}
      </SmartLink>
    );
  }

  if (ad.kind === "product" && !product) return null;
  const cost = product ? getPricing(product, null, flashOn) : null;
  const to = ad.kind === "product" && product && (!ad.link || ad.link === "/shop") ? `/product/${product.id}` : ad.link;
  const image = product ? getThumbnail(product) : "";
  return (
    <SmartLink to={to} onClick={() => clicked(ad, spot)} style={{ background: tone.background, color: tone.text }}
      className={`flex items-center justify-between gap-4 overflow-hidden rounded-2xl ${ad.tone === "white" ? "border border-stone-200" : ""} ${small ? "p-4" : "p-5 md:px-10 md:py-8"}`}>
      <span className="min-w-0 flex-1">
        {ad.label && <span className="mb-1.5 block text-xs font-semibold md:text-sm" style={{ color: tone.soft }}>{ad.label}</span>}
        <b className={`block font-bold leading-tight tracking-tight ${small ? "text-base" : "text-xl md:text-3xl"}`}>{ad.title || (product ? shortName(product.name) : "")}</b>
        {ad.text && <span className={`mt-1.5 block ${small ? "text-xs" : "text-sm md:text-base"}`} style={{ color: tone.soft }}>{ad.text}</span>}
        {cost && (
          <span className={`mt-2 flex flex-wrap items-baseline gap-2 font-bold ${small ? "text-base" : "text-xl md:text-2xl"}`}>
            {cost.from ? "From " : ""}KSh {formatCurrency(cost.price)}
            {cost.was && <s className="text-sm font-normal" style={{ color: tone.soft }}>KSh {formatCurrency(cost.was)}</s>}
          </span>
        )}
        {end && <span className="mt-3 block"><Countdown end={end} light={tone.dark} /></span>}
        {ad.cta && <span className={`mt-3 inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold ${small ? "" : "md:mt-4 md:h-11 md:px-6"}`} style={{ background: tone.button, color: tone.buttonText }}>{ad.cta}</span>}
      </span>
      {image && (
        <span className={`shrink-0 overflow-hidden rounded-xl bg-white ${small ? "h-24 w-24" : "h-32 w-32 md:h-52 md:w-52"}`}>
          <Picture src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
        </span>
      )}
    </SmartLink>
  );
}

export function useAds(spot: AdSpot, categoryIds?: string[]): Ad[] {
  const { ads, ready, previewAd } = useStore();
  if (!ready) return [];
  return ads.filter((ad) => {
    if (!ad.spots.includes(spot) || adProblem(ad)) return false;
    if (ad.id === previewAd) return true;
    if (!adRunning(ad)) return false;
    return !ad.categoryIds.length || Boolean(categoryIds?.some((c) => ad.categoryIds.includes(c)));
  });
}

/** Shows the ads the owner placed here; nothing at all when there are none. */
export default function AdSlot({ spot, categoryIds, className = "", small = false }: { spot: AdSpot; categoryIds?: string[]; className?: string; small?: boolean }) {
  const ads = useAds(spot, categoryIds);
  const { previewAd } = useStore();
  if (!ads.length) return null;
  return (
    <div className={`space-y-4 ${className}`}>
      {ads.map((ad) => (
        <div key={ad.id} data-ad={ad.id} className={`${deviceClass(ad.device)} ${ad.id === previewAd ? "rounded-2xl outline-2 outline-offset-4 outline-blue-500" : ""}`}>
          <AdView ad={ad} spot={spot} small={small} />
        </div>
      ))}
    </div>
  );
}

export function TopLineAds() {
  const ads = useAds("top");
  return (
    <>
      {ads.map((ad) => (
        <div key={ad.id} data-ad={ad.id} className={deviceClass(ad.device)}>
          <SmartLink to={ad.link} onClick={() => clicked(ad, "top")} className="block px-4 py-2 text-center text-[13px] font-medium" style={{ background: TONES[ad.tone].background, color: TONES[ad.tone].text }}>
            <b>{ad.title}</b>{ad.text && <span className="ml-2 opacity-90">{ad.text}</span>}{ad.cta && <span className="ml-2 underline underline-offset-2">{ad.cta}</span>}
          </SmartLink>
        </div>
      ))}
    </>
  );
}

const SEEN = "passmart-popup-seen";

/** At most one pop-up per visit, after a few seconds, and never while someone is paying. */
export function PopupAd() {
  const ads = useAds("popup");
  const { previewAd } = useStore();
  const [path] = useLocation();
  const [open, setOpen] = useState(false);
  const ad = ads.find((a) => a.id === previewAd) ?? ads[0];
  const quiet = /^\/(product|cart|checkout|account)/.test(path);
  const editing = Boolean(ad && ad.id === previewAd);

  useEffect(() => {
    if (!ad || editing || quiet || sessionStorage.getItem(SEEN)) return;
    const id = setTimeout(() => {
      sessionStorage.setItem(SEEN, "1");
      setOpen(true);
    }, 7000);
    return () => clearTimeout(id);
  }, [ad?.id, editing, quiet]);

  if (!ad || (!open && !editing) || (quiet && !editing)) return null;
  return (
    <div data-ad={ad.id} className={`fixed inset-x-3 bottom-20 z-50 md:inset-x-auto md:bottom-6 md:left-6 md:w-96 ${deviceClass(ad.device)}`} role="complementary" aria-label="Offer">
      <div className="relative rounded-2xl bg-white shadow-2xl">
        <AdView ad={ad} spot="popup" small />
        <button type="button" onClick={() => setOpen(false)} className="absolute -right-2 -top-3 flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow" aria-label="Close this offer"><X className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
