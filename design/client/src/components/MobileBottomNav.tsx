import { Link, useLocation } from "wouter";
import { Home, LayoutGrid, Search, ShoppingCart, User } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

const items = [
  { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" || p === "/home" },
  { href: "/shop", label: "Categories", icon: LayoutGrid, match: (p: string) => p.startsWith("/shop") },
  { href: "/shop?focus=search", label: "Search", icon: Search, match: () => false },
  { href: "/cart", label: "Cart", icon: ShoppingCart, match: (p: string) => p.startsWith("/cart") || p.startsWith("/checkout") },
  { href: "/account", label: "Account", icon: User, match: (p: string) => p.startsWith("/account") },
] as const;

export default function MobileBottomNav() {
  const [location] = useLocation();
  const path = location.split("?")[0] || "/";
  const { totalItems } = useCart();

  // Hide on admin routes
  if (path.startsWith("/admin")) return null;

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur print:hidden"
      style={{ paddingBottom: "max(0.25rem, env(safe-area-inset-bottom))" }}
      aria-label="Primary"
    >
      <ul className="grid grid-cols-5 h-14">
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match(path);
          const isCart = href === "/cart";
          return (
            <li key={label} className="min-w-0">
              <Link href={href}>
                <a
                  className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                    active ? "text-orange-600" : "text-gray-500"
                  }`}
                >
                  <span className="relative">
                    <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                    {isCart && totalItems > 0 && (
                      <span className="absolute -top-1.5 -right-2 min-w-[1rem] h-4 px-0.5 rounded-full bg-orange-500 text-[9px] text-white flex items-center justify-center font-bold">
                        {totalItems > 9 ? "9+" : totalItems}
                      </span>
                    )}
                  </span>
                  <span className="truncate max-w-full px-0.5">{label}</span>
                </a>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
