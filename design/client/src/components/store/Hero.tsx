import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Picture from "@/components/store/Picture";
import SmartLink from "@/components/store/SmartLink";
import { useStore } from "@/contexts/SettingsContext";
import { isAvailable, shortName, ShopProduct, useShopData } from "@/hooks/useShopData";
import { trackEvent } from "@/lib/analytics";
import { formatCurrency } from "@/lib/imageUtils";
import { getPricing } from "@/lib/pricing";
import { getThumbnail } from "@/lib/productUtils";
import { blankSlide, datesRunning, Slide, Tone, TONES } from "@/lib/storeSettings";

/** One product from each big category: flash deals first, then the best of the shop. */
function useAutoProducts(): ShopProduct[] {
  const shop = useShopData();
  const { flashOn } = useStore();
  return useMemo(() => {
    const picked: ShopProduct[] = [];
    const used = new Set<string>();
    for (const p of [...shop.pick("flash"), ...shop.pick("featured", { limit: 30 }), ...shop.ranked]) {
      const leaf = String(p.categoryId ?? "");
      if (picked.includes(p) || used.has(leaf) || !isAvailable(p) || !getThumbnail(p)) continue;
      used.add(leaf);
      picked.push(p);
      if (picked.length === 6) break;
    }
    return picked;
  }, [shop.ranked, flashOn]);
}

function SlideView({ slide, first }: { slide: Slide; first: boolean }) {
  const shop = useShopData();
  const { flashOn } = useStore();
  const product = slide.productId ? shop.byProductId.get(slide.productId) : undefined;
  const tone = TONES[slide.tone];
  const to = slide.link || (product ? `/product/${product.id}` : "/shop");
  const click = () => trackEvent("banner_click", { banner: slide.title || product?.name || slide.id });

  if (slide.kind === "picture") {
    const wide = slide.image || slide.phoneImage;
    return (
      <SmartLink to={to} onClick={click} className="block h-full bg-stone-100" aria-label={slide.title || "See the offer"}>
        {slide.phoneImage && <img src={slide.phoneImage} alt={slide.title} className="h-full w-full object-cover md:hidden" />}
        <img src={wide} alt={slide.title} className={`h-full w-full object-cover ${slide.phoneImage ? "hidden md:block" : ""}`} />
      </SmartLink>
    );
  }
  const cost = product ? getPricing(product, null, flashOn) : null;
  const image = slide.image || (product ? getThumbnail(product) : "");
  return (
    <SmartLink to={to} onClick={click} style={{ background: tone.background, color: tone.text }} className="grid h-full grid-cols-[1.1fr_1fr] items-center gap-3 p-5 sm:gap-6 sm:p-8 lg:p-12">
      <span className="min-w-0">
        {(slide.label || cost?.flash) && <span className="mb-2 block text-xs font-semibold sm:text-sm" style={{ color: tone.soft }}>{slide.label || "Flash sale"}</span>}
        <b className="line-clamp-3 text-[1.25rem] sm:line-clamp-4 font-extrabold leading-[1.1] tracking-tight sm:text-3xl lg:text-[2.6rem]">{slide.title || (product ? shortName(product.name) : "Welcome to Passmartshop")}</b>
        {slide.text && <span className="mt-2 hidden text-base sm:block" style={{ color: tone.soft }}>{slide.text}</span>}
        {cost && (
          <span className="mt-2 flex flex-wrap items-baseline gap-x-2 text-lg font-bold sm:mt-4 sm:text-2xl">
            {cost.from ? "From " : ""}KSh {formatCurrency(cost.price)}
            {cost.was && <s className="text-sm font-normal sm:text-base" style={{ color: tone.soft }}>KSh {formatCurrency(cost.was)}</s>}
          </span>
        )}
        {slide.cta && <span className="mt-4 inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold sm:h-12 sm:px-7 sm:text-base" style={{ background: tone.button, color: tone.buttonText }}>{slide.cta}</span>}
      </span>
      {image && (
        <span className="aspect-square max-h-full w-full justify-self-end overflow-hidden rounded-2xl bg-white sm:rounded-3xl lg:w-[88%]">
          <Picture src={image} size={1000} alt="" className="h-full w-full object-cover" loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} />
        </span>
      )}
    </SmartLink>
  );
}

function SideTile({ product, tone }: { product: ShopProduct; tone: Tone }) {
  const { flashOn } = useStore();
  const cost = getPricing(product, null, flashOn);
  const t = TONES[tone];
  return (
    <SmartLink to={`/product/${product.id}`} className="flex min-h-0 flex-1 items-center gap-4 overflow-hidden rounded-3xl p-5" style={{ background: t.background, color: t.text }}>
      <span className="min-w-0 flex-1">
        <b className="line-clamp-3 text-lg font-bold leading-tight">{shortName(product.name, 40)}</b>
        <span className="mt-2 block font-bold" style={{ color: t.dark ? t.text : "#c2410c" }}>{cost.from ? "From " : ""}KSh {formatCurrency(cost.price)}</span>
      </span>
      <Picture src={getThumbnail(product)} alt="" className="aspect-square h-full max-h-36 rounded-2xl bg-white object-cover" />
    </SmartLink>
  );
}

const AUTO_TONES: Tone[] = ["sunset", "dark", "cream", "orange"];

export default function Hero() {
  const { settings, ready } = useStore();
  const shop = useShopData();
  const auto = useAutoProducts();
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const { hero } = settings;

  const slides = useMemo(() => {
    const own = hero.slides.filter((s) => s.on && datesRunning(s.start, s.end) && (s.kind === "picture" ? s.image || s.phoneImage : s.title || shop.byProductId.has(s.productId)));
    if (own.length && !hero.auto) return own;
    const ready = auto.slice(0, 4).map((p, i): Slide => ({ ...blankSlide(), id: `auto-${p.id}`, productId: p.id, tone: AUTO_TONES[i], cta: "Shop now" }));
    return [...own, ...ready].slice(0, 6);
  }, [hero, auto, shop.byProductId]);

  const side = useMemo(() => {
    const shown = new Set(slides.map((s) => s.productId));
    return auto.filter((p) => !shown.has(p.id)).slice(0, 2);
  }, [auto, slides]);

  const go = (i: number) => {
    const el = track.current;
    if (el && slides.length) el.scrollTo({ left: ((i + slides.length) % slides.length) * el.clientWidth, behavior: "smooth" });
  };

  useEffect(() => {
    if (held || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => !document.hidden && go(at + 1), Math.max(3, hero.seconds) * 1000);
    return () => clearInterval(id);
  }, [at, held, slides.length, hero.seconds]);

  if (!hero.on) return null;
  const frame = "h-[256px] sm:h-[340px] lg:h-[430px]";
  if (!ready || (shop.loading && !slides.length)) return <section className="container pt-3 md:pt-5"><div className={`${frame} animate-pulse rounded-3xl bg-orange-100`} /></section>;
  if (!slides.length) return null;
  const two = hero.sideOn && side.length === 2;

  return (
    <section className="container pt-3 md:pt-5" aria-label="Offers">
      <div className={`grid gap-4 ${two ? "lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)]" : ""}`}>
        <div className="relative min-w-0 overflow-hidden rounded-3xl" onPointerDown={() => setHeld(true)} onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}>
          <div ref={track} className={`flex ${frame} snap-x snap-mandatory overflow-x-auto scrollbar-hide`} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {slides.map((s, i) => <div key={s.id} className="h-full w-full shrink-0 snap-start"><SlideView slide={s} first={i === 0} /></div>)}
          </div>
          {slides.length > 1 && (
            <>
              <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2">
                {slides.map((s, i) => (
                  <button key={s.id} type="button" onClick={() => { setHeld(true); go(i); }} aria-label={`Show offer ${i + 1}`} className="flex h-8 w-6 items-center justify-center">
                    <span className={`h-2 rounded-full shadow transition-all ${i === at ? "w-5 bg-white ring-1 ring-black/15" : "w-2 bg-white/60 ring-1 ring-black/10"}`} />
                  </button>
                ))}
              </div>
              {[-1, 1].map((way) => (
                <button key={way} type="button" onClick={() => go(at + way)} aria-label={way < 0 ? "Previous offer" : "Next offer"} className={`absolute bottom-4 hidden h-10 w-10 items-center justify-center rounded-full bg-white/90 text-stone-800 shadow hover:bg-white lg:flex ${way < 0 ? "right-16" : "right-4"}`}>
                  {way < 0 ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                </button>
              ))}
            </>
          )}
        </div>
        {two && <div className="hidden flex-col gap-4 lg:flex"><SideTile product={side[0]} tone="cream" /><SideTile product={side[1]} tone="dark" /></div>}
      </div>
    </section>
  );
}
