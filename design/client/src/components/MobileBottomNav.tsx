import { Link, useLocation } from "wouter";
import { Home, LayoutGrid, ShoppingCart, User, Zap } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useStore } from "@/contexts/SettingsContext";

/** Phone navigation. Hidden where a page has its own button at the bottom. */
export default function MobileBottomNav({ onCategories }: { onCategories: () => void }) {
  const [path] = useLocation();
  const { totalItems } = useCart();
  const { flashOn } = useStore();
  const item = (active: boolean) => `relative flex h-full w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-orange-700" : "text-stone-600"}`;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden" aria-label="Main">
      <ul className="grid h-15 grid-cols-5">
        <li><Link href="/" className={item(path === "/" || path === "/home")}><Home className="h-5 w-5" />Home</Link></li>
        <li><button type="button" onClick={onCategories} className={item(false)}><LayoutGrid className="h-5 w-5" />Categories</button></li>
        <li>{flashOn
          ? <Link href="/flash-sale" className={item(path === "/flash-sale")}><Zap className="h-5 w-5" />Flash sale</Link>
          : <Link href="/shop" className={item(path === "/shop")}><Zap className="h-5 w-5" />Shop</Link>}</li>
        <li><Link href="/cart" className={item(path === "/cart")}>
          <ShoppingCart className="h-5 w-5" />Cart
          {totalItems > 0 && <span className="absolute left-1/2 top-1.5 ml-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white">{totalItems > 99 ? "99+" : totalItems}</span>}
        </Link></li>
        <li><Link href="/account" className={item(path.startsWith("/account"))}><User className="h-5 w-5" />Account</Link></li>
      </ul>
    </nav>
  );
}
