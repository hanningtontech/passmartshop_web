import { Link } from "wouter";
import { ShoppingCart, Flame } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ProgressiveImage } from "@/components/ProgressiveImage";
import { useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { buildSrcSet, formatCurrency, getLowQualityImageUrl } from "@/lib/imageUtils";
import {
  getDisplayCompareAtPrice,
  getDisplayPrice,
  getPrimaryVariant,
  getThumbnail,
  type Variant,
} from "@/lib/productUtils";

type ProductCardData = {
  id: string | number;
  name: string;
  categoryId?: string;
  basePrice?: string;
  originalPrice?: string;
  price?: number;
  compareAtPrice?: number | null;
  images?: string[];
  imageUrls?: string[];
  primaryImageUrl?: string;
  hasVariants?: boolean;
  featured?: boolean;
  isNew?: boolean;
  rating?: number;
  reviewCount?: number;
  soldCount?: number;
  inStock?: boolean;
  stockCount?: string;
  stockQuantity?: number;
  localStock?: boolean;
  flashSale?: boolean;
  flashSalePrice?: number | string;
  subProducts?: Variant[];
};

type ProductCardSize = "default" | "small";

export default function ProductCard({
  product,
  size = "default",
}: {
  product: ProductCardData;
  size?: ProductCardSize;
}) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const { addToCart } = useCart();

  const isSmall = size === "small";
  const hasVariants = product.subProducts != null && product.subProducts.length > 0;

  const variant = getPrimaryVariant(product);
  const regularPrice = getDisplayPrice(product, variant);
  const flashPrice =
    product.flashSalePrice != null
      ? typeof product.flashSalePrice === "number"
        ? product.flashSalePrice
        : parseFloat(String(product.flashSalePrice))
      : null;
  const basePrice =
    product.flashSale && flashPrice != null && !Number.isNaN(flashPrice) && flashPrice >= 0
      ? flashPrice
      : regularPrice;

  const variantCompareAt = getDisplayCompareAtPrice(product, variant);
  const rawOriginal =
    variantCompareAt ??
    product.compareAtPrice ??
    (product.originalPrice ? parseFloat(product.originalPrice) : null);
  const originalPrice =
    typeof rawOriginal === "number" && !Number.isNaN(rawOriginal)
      ? rawOriginal
      : product.flashSale
        ? regularPrice
        : null;

  const discount = originalPrice
    ? Math.round(((originalPrice - basePrice) / originalPrice) * 100)
    : 0;

  const cardImageSrc = getThumbnail(product, variant) ?? "";
  const cardImageLow = cardImageSrc ? getLowQualityImageUrl(cardImageSrc) : null;
  const cardImageSrcSet = cardImageSrc
    ? buildSrcSet(cardImageSrc, isSmall ? [160, 240, 320, 400] : [240, 360, 480, 640])
    : undefined;

  const stockText = (() => {
    if (!product.inStock) return "Out of stock";
    const sq = product.stockQuantity;
    const sc = product.stockCount;
    let n: number | null = null;
    if (typeof sq === "number" && Number.isFinite(sq) && sq >= 0) n = sq;
    else if (sc != null) {
      const parsed = parseInt(String(sc), 10);
      if (!Number.isNaN(parsed) && parsed >= 0) n = parsed;
    }
    if (n != null && n > 0 && n <= 5) return `Only ${n} left`;
    return "In stock";
  })();

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(
      {
        id: product.id,
        name: product.name,
        basePrice: String(basePrice),
        images: product.images || product.imageUrls || [],
      },
      1
    );
  };

  return (
    <Card className="overflow-hidden group min-w-0 flex flex-col pt-0 h-full border border-gray-200 shadow-none hover:border-orange-200 hover:shadow-md transition-all duration-200 bg-white rounded-xl">
      <CardContent className="p-0 flex flex-col flex-1 min-h-0 h-full">
        <Link href={`/product/${product.id}`} className="block min-w-0 flex-shrink-0">
          <div
            className="relative w-full aspect-square overflow-hidden bg-gray-50 cursor-pointer"
          >
            {cardImageSrc ? (
              <>
                {!imageLoaded && (
                  <Skeleton className="absolute inset-0 w-full h-full rounded-none" />
                )}
                <ProgressiveImage
                  src={cardImageSrc}
                  placeholderSrc={cardImageLow}
                  alt={product.name}
                  loading="lazy"
                  sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                  srcSet={cardImageSrcSet}
                  containerClassName="absolute inset-0 md:group-hover:scale-[1.03] transition-transform duration-300"
                  className="md:group-hover:scale-[1.03] transition-transform duration-300"
                  onLoad={() => setImageLoaded(true)}
                />
              </>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100 text-gray-400 text-xs">
                No image
              </div>
            )}

            <div
              className={`absolute ${isSmall ? "top-1.5 left-1.5" : "top-2 left-2"} flex flex-col gap-1 items-start`}
            >
              {product.isNew && (
                <span className="bg-orange-500 text-white px-1.5 py-0.5 text-[10px] font-semibold rounded leading-tight">
                  New
                </span>
              )}
              {product.flashSale && (
                <span className="inline-flex items-center gap-0.5 bg-orange-600 text-white px-1.5 py-0.5 text-[10px] font-semibold rounded leading-tight">
                  <Flame className="h-3 w-3" />
                  Sale
                </span>
              )}
            </div>

            <div
              className={`absolute ${isSmall ? "top-1.5 right-1.5" : "top-2 right-2"} flex flex-col gap-1 items-end`}
            >
              {discount > 0 && (
                <span className="bg-red-500 text-white px-1.5 py-0.5 text-[10px] font-semibold rounded leading-tight whitespace-nowrap">
                  -{discount}%
                </span>
              )}
              {product.featured && !product.isNew && (
                <span className="bg-amber-500 text-white px-1.5 py-0.5 text-[10px] font-semibold rounded leading-tight">
                  Featured
                </span>
              )}
            </div>
          </div>
        </Link>

        <div
          className={`flex flex-col flex-1 min-h-0 ${
            isSmall ? "p-2.5 gap-1.5" : "p-3 gap-2"
          }`}
        >
          <Link href={`/product/${product.id}`} className="min-w-0">
            <h3
              className={`font-semibold text-gray-900 leading-snug line-clamp-2 hover:text-orange-600 transition break-words ${
                isSmall ? "text-xs sm:text-sm" : "text-sm"
              }`}
            >
              {product.name}
            </h3>
          </Link>

          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0 min-w-0">
            <span
              className={`font-bold text-orange-600 whitespace-nowrap ${
                isSmall ? "text-sm" : "text-base"
              }`}
            >
              KSh {formatCurrency(basePrice)}
            </span>
            {originalPrice != null && originalPrice > basePrice && (
              <span className="text-xs text-gray-400 line-through whitespace-nowrap">
                KSh {formatCurrency(originalPrice)}
              </span>
            )}
          </div>

          <p
            className={`font-medium ${
              product.inStock ? "text-green-600" : "text-red-600"
            } ${isSmall ? "text-[11px]" : "text-xs"}`}
          >
            {stockText}
          </p>

          <div className="mt-auto pt-1">
            {!product.inStock ? (
              <Link href={`/product/${product.id}`}>
                <a className="flex w-full items-center justify-center h-9 rounded-lg bg-gray-100 text-gray-600 text-xs font-semibold hover:bg-gray-200 transition">
                  View details
                </a>
              </Link>
            ) : hasVariants ? (
              <Link href={`/product/${product.id}`}>
                <a className="flex w-full items-center justify-center h-9 rounded-lg bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 transition">
                  Choose options
                </a>
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleAdd}
                className="flex w-full items-center justify-center gap-1.5 h-9 rounded-lg bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 transition"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                Add to cart
              </button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
