import { Link } from "wouter";
import { Plus, ShoppingCart, Star, Zap } from "lucide-react";
import { toast } from "sonner";
import Picture from "@/components/store/Picture";
import { useCart } from "@/contexts/CartContext";
import { useStore } from "@/contexts/SettingsContext";
import { useRatings } from "@/hooks/useCatalog";
import { isAvailable, ShopProduct, stockLeft } from "@/hooks/useShopData";
import { formatCurrency } from "@/lib/imageUtils";
import { getPricing } from "@/lib/pricing";
import { getThumbnail } from "@/lib/productUtils";

/** One product in a list. What it shows is set in the admin under Shop design → Product lists. */
export default function ProductCard({ product }: { product: ShopProduct; size?: string }) {
  const { addToCart } = useCart();
  const { settings, flashOn } = useStore();
  const list = settings.listing;
  const { price, was, off, flash, from } = getPricing(product, null, flashOn);
  const options = (product.subProducts?.length ?? 0) > 0;
  const left = options ? null : stockLeft(product as never);
  const available = isAvailable(product);
  const rating = useRatings().get(product.id);
  const image = getThumbnail(product);
  const href = `/product/${product.id}`;

  const add = () => {
    addToCart({ id: product.id, name: product.name, basePrice: String(price), images: product.images?.length ? product.images : image ? [image] : [] }, 1);
    toast.success("Added to your cart");
  };

  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition-colors hover:border-orange-300">
      <Link href={href} className="relative block aspect-square overflow-hidden bg-white" tabIndex={-1} aria-hidden>
        <Picture src={image} alt="" loading="lazy" width={480} height={480}
          className={`h-full w-full transition-transform duration-300 md:group-hover:scale-[1.04] ${list.imageFit === "contain" ? "object-contain p-2" : "object-cover"} ${available ? "" : "opacity-50"}`} />
        {list.showBadges && (
          <span className="absolute left-2 top-2 flex flex-col items-start gap-1">
            {off > 0 && <b className="rounded-md bg-red-600 px-1.5 py-0.5 text-[11px] font-bold text-white">-{off}%</b>}
            {flash ? (
              <b className="inline-flex items-center gap-0.5 rounded-md bg-stone-900 px-1.5 py-0.5 text-[11px] font-semibold text-white"><Zap className="h-3 w-3 fill-orange-400 text-orange-400" />Flash</b>
            ) : product.isNew && !off ? (
              <b className="rounded-md bg-orange-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">New</b>
            ) : null}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-2.5 sm:p-3">
        <h3 className="line-clamp-2 min-h-[2.5em] text-[13px] font-medium leading-tight text-stone-800 sm:text-sm">
          <Link href={href} className="after:absolute after:inset-0 after:content-[''] hover:text-orange-700">{product.name}</Link>
        </h3>
        {list.showRating && rating && (
          <span className="inline-flex items-center gap-1 text-xs text-stone-600">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{rating.average.toFixed(1)} ({rating.count})
          </span>
        )}
        <div className="mt-auto flex items-end justify-between gap-2">
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-base font-bold leading-tight text-orange-700 sm:text-lg">
            <span className="whitespace-nowrap">{from && <small className="text-xs font-medium text-stone-500">From </small>}KSh {formatCurrency(price)}</span>
            {was && <s className="whitespace-nowrap text-xs font-normal text-stone-500">KSh {formatCurrency(was)}</s>}
          </p>
          {list.cardButton === "icon" && available && (
            options ? (
              <Link href={href} className="relative z-[1] flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white hover:bg-orange-700" aria-label={`Choose options for ${product.name}`}><Plus className="h-5 w-5" /></Link>
            ) : (
              <button type="button" onClick={add} className="relative z-[1] flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white hover:bg-orange-700" aria-label={`Add ${product.name} to cart`}><Plus className="h-5 w-5" /></button>
            )
          )}
        </div>
        {list.showStock && (
          <p className={`text-xs sm:text-xs ${!available ? "text-red-700" : left !== null && left > 0 && left <= 5 ? "font-medium text-amber-700" : "text-green-700"}`}>
            {!available ? "Out of stock" : left !== null && left > 0 && left <= 5 ? `Only ${left} left` : "In stock"}
          </p>
        )}
        {list.cardButton === "button" && (
          !available || options ? (
            <Link href={href} className={`relative z-[1] mt-1 flex h-10 items-center justify-center rounded-xl text-[13px] font-semibold ${available ? "border border-orange-600 text-orange-700 hover:bg-orange-50" : "bg-stone-100 text-stone-600 hover:bg-stone-200"}`}>
              {available ? "Choose options" : "View details"}
            </Link>
          ) : (
            <button type="button" onClick={add} className="relative z-[1] mt-1 flex h-10 items-center justify-center gap-1.5 rounded-xl bg-orange-600 text-[13px] font-semibold text-white hover:bg-orange-700">
              <ShoppingCart className="h-4 w-4" />Add to cart
            </button>
          )
        )}
      </div>
    </article>
  );
}
