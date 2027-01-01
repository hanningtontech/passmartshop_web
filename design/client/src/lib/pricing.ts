import { getDisplayCompareAtPrice, getDisplayPrice, type ProductWithVariants, type Variant } from "@/lib/productUtils";

export type Pricing = { price: number; was: number | null; off: number; flash: boolean; from: boolean };

/** The one place that decides what a product costs: cards, product page, cart, ads and posters all use it. */
export function getPricing(
  product: ProductWithVariants & { flashSale?: boolean; flashSalePrice?: number | string | null },
  variant: Variant | null | undefined,
  flashOn: boolean
): Pricing {
  const normal = getDisplayPrice(product, variant);
  const options = Array.isArray(product.subProducts) ? product.subProducts : [];
  const deal = Number(product.flashSalePrice);
  const flash = Boolean(flashOn && product.flashSale && !options.length && Number.isFinite(deal) && deal > 0 && deal < normal);
  const price = flash ? deal : normal;
  const compare = getDisplayCompareAtPrice(product, variant) ?? (flash ? normal : null);
  const was = compare != null && compare > price ? compare : null;
  const prices = new Set(options.map((o) => Number(o.price)).filter((n) => n > 0));
  return { price, was, off: was ? Math.round(((was - price) / was) * 100) : 0, flash, from: !variant && prices.size > 1 };
}
