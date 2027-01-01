import { ReactNode, useEffect, useState } from "react";
import { ExternalLink, FileUp, Home, Image, Layers, ListChecks, LogOut, Megaphone, Menu, Package, Palette, ShoppingBag, Star, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAdminAuth } from "@/hooks/useAdminAuth";

const MENU = [
  { title: "", items: [["Overview", "/admin", Home], ["Orders", "/admin/orders", ShoppingBag]] },
  { title: "What you sell", items: [["Products", "/admin/products", Package], ["Categories", "/admin/categories", Layers], ["Reviews", "/admin/reviews", Star]] },
  { title: "How it looks", items: [["Shop design", "/admin/design", Palette], ["Ads", "/admin/ads", Megaphone], ["Pictures and posts", "/admin/create", Image]] },
  { title: "More", items: [["Product types", "/admin/product-types", ListChecks], ["Import and export", "/admin/import-export", FileUp]] },
] as const;

function Nav() {
  const [path] = useLocation();
  const { user, logout } = useAdminAuth();
  return (
    <>
      <nav className="flex-1 overflow-y-auto p-3" aria-label="Admin">
        {MENU.map((group) => (
          <div key={group.title} className="mb-4">
            {group.title && <span className="mb-1 block px-3 text-xs font-semibold text-stone-500">{group.title}</span>}
            {group.items.map(([label, href, Icon]) => {
              const on = href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`);
              return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium ${on ? "bg-orange-600 text-white" : "text-stone-700 hover:bg-orange-50 hover:text-orange-700"}`}><Icon className="h-5 w-5 shrink-0" />{label}</Link>;
            })}
          </div>
        ))}
      </nav>
      <div className="border-t border-stone-200 p-3">
        <a href="/" target="_blank" rel="noopener" className="flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-stone-700 hover:bg-orange-50"><ExternalLink className="h-5 w-5" />Open the shop</a>
        <button type="button" onClick={() => void logout()} className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-stone-700 hover:bg-orange-50"><LogOut className="h-5 w-5" />Sign out</button>
        {user?.email && <span className="block truncate px-3 pt-1 text-xs text-stone-500">{user.email}</span>}
      </div>
    </>
  );
}

export default function AdminLayout({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const [path] = useLocation();
  useEffect(() => setOpen(false), [path]);
  const brand = <span className="flex items-center gap-2.5"><img src="/favicon.png" alt="" className="h-8 w-8" /><b className="text-lg tracking-tight">Passmartshop</b></span>;
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-stone-200 bg-white lg:flex"><div className="flex h-16 items-center px-5">{brand}</div><Nav /></aside>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-stone-200 bg-white px-4 lg:hidden">
        {brand}
        <button type="button" onClick={() => setOpen(true)} className="-mr-2 flex h-11 w-11 items-center justify-center" aria-label="Open the menu"><Menu className="h-6 w-6" /></button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} aria-label="Close the menu" />
          <aside className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col bg-white">
            <div className="flex h-14 items-center justify-between px-4">{brand}<button type="button" autoFocus onClick={() => setOpen(false)} className="flex h-11 w-11 items-center justify-center" aria-label="Close"><X className="h-6 w-6" /></button></div>
            <Nav />
          </aside>
        </div>
      )}
      <main className={`mx-auto p-4 md:p-8 ${wide ? "" : "max-w-6xl"}`}>{children}</main>
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold tracking-tight sm:text-2xl md:text-3xl">{title}</h1>{children && <div className="flex flex-wrap gap-2">{children}</div>}</div>;
}
