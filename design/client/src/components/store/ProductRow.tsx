import { ReactNode, useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import SmartLink from "@/components/store/SmartLink";
import type { ShopProduct } from "@/hooks/useShopData";

export function SectionTitle({ title, link, children }: { title: string; link?: string; children?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 md:mb-4">
      <h2 className="text-lg font-bold tracking-tight text-stone-900 sm:text-xl md:text-2xl">{title}</h2>
      {children && <div className="order-last w-full sm:order-none sm:mr-auto sm:w-auto">{children}</div>}
      {link && (
        <SmartLink to={link} className="inline-flex items-center gap-1 text-sm font-semibold text-orange-700 hover:underline">
          See all <ArrowRight className="h-4 w-4" />
        </SmartLink>
      )}
    </div>
  );
}

/** Products in a row that slides (with arrows on computers), or in a grid. */
export default function ProductRow({ products, layout = "row" }: { products: ShopProduct[]; layout?: "row" | "grid" }) {
  const track = useRef<HTMLDivElement>(null);
  const move = (way: number) => track.current?.scrollBy({ left: way * track.current.clientWidth * 0.8, behavior: "smooth" });
  if (layout === "grid") {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    );
  }
  // A few products fill the width on computers instead of leaving a gap.
  const few = products.length >= 3 && products.length <= 5;
  const columns = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5" }[products.length] ?? "";
  return (
    <div className="group/row relative">
      <div ref={track} className={`-mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 scrollbar-hide sm:-mx-6 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0 ${few ? `lg:grid lg:overflow-visible ${columns}` : ""}`}>
        {products.map((p) => (
          <div key={p.id} className={`w-[44vw] max-w-[190px] shrink-0 snap-start md:w-[216px] md:max-w-none ${few ? "lg:w-auto" : ""}`}>
            <ProductCard product={p} />
          </div>
        ))}
      </div>
      {products.length > 5 && [-1, 1].map((way) => (
        <button key={way} type="button" onClick={() => move(way)} aria-label={way < 0 ? "Show earlier products" : "Show more products"}
          className={`absolute top-[36%] hidden h-11 w-11 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow-md transition hover:text-orange-700 lg:flex ${way < 0 ? "-left-5" : "-right-5"}`}>
          {way < 0 ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
        </button>
      ))}
    </div>
  );
}
