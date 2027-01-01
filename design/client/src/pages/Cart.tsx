import { Link, useLocation } from "wouter";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import AdSlot from "@/components/store/Ads";
import Picture from "@/components/store/Picture";
import ProductRow, { SectionTitle } from "@/components/store/ProductRow";
import { useCart } from "@/contexts/CartContext";
import { useStore } from "@/contexts/SettingsContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useShopData } from "@/hooks/useShopData";
import { formatCurrency } from "@/lib/imageUtils";

export default function Cart() {
  const [, go] = useLocation();
  const { settings } = useStore();
  const shop = useShopData();
  const { items, removeFromCart, updateQuantity, totalPrice, totalItems } = useCart();
  usePageMeta({ title: "Shopping Cart", description: "Your Passmartshop shopping cart.", canonicalPath: "/cart", robots: "noindex, nofollow" });

  if (!items.length) {
    const ideas = shop.pick("bestsellers", { limit: 10 });
    return (
      <div className="container py-8 md:py-12">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center md:p-14">
          <ShoppingCart className="mx-auto h-12 w-12 text-orange-600" />
          <h1 className="mt-4 text-2xl font-bold sm:text-2xl md:text-3xl">Your cart is empty</h1>
          <Link href="/shop" className="mt-6 inline-flex h-12 items-center rounded-xl bg-orange-600 px-7 font-semibold text-white hover:bg-orange-700">Start shopping</Link>
        </div>
        {ideas.length > 0 && <div className="mt-10"><SectionTitle title="Best sellers" link="/shop?sort=bestselling" /><ProductRow products={ideas} /></div>}
      </div>
    );
  }

  const step = "flex h-11 w-11 items-center justify-center text-stone-800 hover:text-orange-700";
  return (
    <div className="container py-5 md:py-10">
      <h1 className="mb-5 text-2xl font-bold tracking-tight sm:text-2xl md:text-4xl">Your cart</h1>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
        <ul className="h-fit divide-y divide-stone-200 rounded-3xl border border-stone-200 bg-white px-4 md:px-6">
          {items.map((item) => {
            const price = Number(item.basePrice) || 0;
            return (
              <li key={`${item.id}_${item.variantId ?? ""}`} className="flex gap-3 py-4 md:gap-5 md:py-5">
                <Link href={`/product/${item.id}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-stone-100 md:h-28 md:w-28"><Picture src={item.images?.[0]} alt="" className="h-full w-full object-cover" /></Link>
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                  <div>
                    <Link href={`/product/${item.id}`} className="line-clamp-2 text-sm font-semibold leading-snug text-stone-900 hover:text-orange-700 md:text-base">{item.name}</Link>
                    {item.variantName && <span className="text-sm text-stone-600">{item.variantName}</span>}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center">
                      <span className="inline-flex items-center rounded-xl border border-stone-300">
                        <button type="button" onClick={() => updateQuantity(item.id, item.quantity - 1, item.variantId)} disabled={item.quantity <= 1} className={`${step} disabled:opacity-35`} aria-label="One less"><Minus className="h-4 w-4" /></button>
                        <b className="min-w-6 text-center tabular-nums">{item.quantity}</b>
                        <button type="button" onClick={() => updateQuantity(item.id, item.quantity + 1, item.variantId)} className={step} aria-label="One more"><Plus className="h-4 w-4" /></button>
                      </span>
                      <button type="button" onClick={() => removeFromCart(item.id, item.variantId)} className="ml-1 flex h-11 w-11 items-center justify-center text-stone-500 hover:text-red-700" aria-label={`Remove ${item.name}`}><Trash2 className="h-5 w-5" /></button>
                    </span>
                    <span className="text-right"><b className="block whitespace-nowrap text-base text-stone-900 md:text-lg">KSh {formatCurrency(price * item.quantity)}</b>{item.quantity > 1 && <span className="text-xs text-stone-600">KSh {formatCurrency(price)} each</span>}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <div>
          <div className="rounded-3xl border border-stone-200 bg-white p-5 md:p-6 lg:sticky lg:top-36">
            <div className="flex items-baseline justify-between"><span className="text-stone-600">{totalItems} {totalItems === 1 ? "item" : "items"}</span><b className="text-2xl text-orange-700">KSh {formatCurrency(totalPrice)}</b></div>
            <ul className="mt-4 space-y-1.5 border-t border-stone-200 pt-4 text-sm text-stone-700"><li>{settings.delivery.insideText}</li><li>{settings.delivery.outsideText}</li><li>{settings.delivery.paymentText}</li></ul>
            <button type="button" onClick={() => go("/checkout")} className="mt-5 hidden h-13 w-full rounded-xl bg-orange-600 text-base font-semibold text-white hover:bg-orange-700 md:block">Go to checkout</button>
            <Link href="/shop" className="mt-3 flex h-12 items-center justify-center rounded-xl border border-stone-300 text-sm font-semibold text-stone-800 hover:border-orange-500">Continue shopping</Link>
          </div>
        </div>
      </div>
      <AdSlot spot="cart" className="mt-10" />
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 border-t border-stone-200 bg-white px-4 pb-[max(.625rem,env(safe-area-inset-bottom))] pt-2.5 md:hidden">
        <span><span className="block text-xs text-stone-600">Total</span><b className="whitespace-nowrap text-lg leading-tight text-stone-900">KSh {formatCurrency(totalPrice)}</b></span>
        <button type="button" onClick={() => go("/checkout")} className="h-12 flex-1 rounded-xl bg-orange-600 font-semibold text-white">Go to checkout</button>
      </div>
    </div>
  );
}
