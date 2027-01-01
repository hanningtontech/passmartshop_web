import { ReactNode, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  BarChart3,
  Package,
  Layers,
  LogOut,
  Menu,
  X,
  Settings,
  FileUp,
  ChevronRight,
  Store,
  ShoppingBag,
} from "lucide-react";
import { setAdminAuthed } from "@/lib/adminAuth";

interface AdminLayoutProps {
  children: ReactNode;
}

const menuItems = [
  { label: "Dashboard", path: "/admin", icon: BarChart3 },
  { label: "Categories", path: "/admin/categories", icon: Layers },
  { label: "Product Types", path: "/admin/product-types", icon: Settings },
  { label: "Products", path: "/admin/products", icon: Package },
  { label: "Orders", path: "/admin/orders", icon: ShoppingBag },
  { label: "Import/Export", path: "/admin/import-export", icon: FileUp },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [location] = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const handleLogout = () => {
    setAdminAuthed(false);
    window.location.href = "/admin";
  };

  const isActive = (path: string) =>
    path === "/admin" ? location === "/admin" : location.startsWith(path);

  const showDesktopLabels = !desktopCollapsed;

  const navLinkClass = (active: boolean, compact: boolean) =>
    `flex items-center gap-3 min-h-11 px-4 rounded-lg transition-all duration-200 ${
      compact && !showDesktopLabels ? "justify-center px-0" : ""
    } ${
      active
        ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
        : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent"
    }`;

  const SidebarBody = ({ mode }: { mode: "mobile" | "desktop" }) => {
    const compact = mode === "desktop" && desktopCollapsed;
    return (
      <>
        <div
          className={`h-14 md:h-16 flex items-center px-3 border-b border-slate-800 bg-slate-900/50 shrink-0 ${
            compact ? "justify-center" : "justify-between"
          }`}
        >
          {!compact && (
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 md:w-10 md:h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center text-white font-bold text-base md:text-lg shadow-lg shrink-0">
                PS
              </div>
              <div className="min-w-0">
                <h1 className="text-white font-bold text-sm truncate">
                  Passmartshop
                </h1>
                <p className="text-xs text-slate-400">Admin Panel</p>
              </div>
            </div>
          )}
          {mode === "mobile" ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors"
              aria-label="Close menu"
            >
              <X size={22} className="text-slate-400" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setDesktopCollapsed((v) => !v)}
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors"
              aria-label={
                desktopCollapsed ? "Expand sidebar" : "Collapse sidebar"
              }
            >
              {desktopCollapsed ? (
                <Menu size={20} className="text-slate-400" />
              ) : (
                <X size={20} className="text-slate-400" />
              )}
            </button>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link key={item.path} href={item.path}>
                <a
                  className={navLinkClass(active, mode === "desktop")}
                  onClick={() => mode === "mobile" && setMobileOpen(false)}
                >
                  <Icon size={20} className="flex-shrink-0 h-5 w-5" />
                  {!compact && (
                    <>
                      <span className="flex-1 font-medium text-sm">
                        {item.label}
                      </span>
                      {active && (
                        <ChevronRight size={16} className="text-orange-400" />
                      )}
                    </>
                  )}
                </a>
              </Link>
            );
          })}
        </nav>

        <div
          className="border-t border-slate-800 p-3 space-y-2 bg-slate-900/50 shrink-0"
          style={{
            paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
          }}
        >
          {!compact && (
            <div className="px-2 py-2 bg-slate-800/50 rounded-lg">
              <p className="text-xs text-slate-400">Signed in</p>
              <p className="text-sm font-medium text-white truncate">Admin</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 min-h-11 px-4 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors ${
              compact ? "justify-center px-0" : ""
            }`}
            aria-label="Logout"
          >
            <LogOut size={18} className="h-5 w-5 shrink-0" />
            {!compact && <span className="text-sm font-medium">Logout</span>}
          </button>
        </div>
      </>
    );
  };

  return (
    <div className="flex h-[100dvh] bg-slate-950">
      <aside
        className={`hidden md:flex ${
          desktopCollapsed ? "w-20" : "w-64"
        } bg-gradient-to-b from-slate-900 to-slate-950 border-r border-slate-800 transition-all duration-300 flex-col shadow-2xl shrink-0`}
      >
        <SidebarBody mode="desktop" />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/60"
            aria-label="Close menu overlay"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[min(18rem,85vw)] bg-gradient-to-b from-slate-900 to-slate-950 border-r border-slate-800 flex flex-col shadow-2xl">
            <SidebarBody mode="mobile" />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 md:h-16 bg-gradient-to-r from-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-between gap-3 px-4 md:px-6 lg:px-8 shadow-lg shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              className="md:hidden min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors -ml-1"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={22} className="text-slate-300" />
            </button>
            <div className="min-w-0">
              <h2 className="text-lg md:text-xl font-bold text-white truncate">
                Admin
              </h2>
              <p className="text-xs text-slate-400 hidden sm:block">
                Manage your store
              </p>
            </div>
          </div>
          <a
            href="https://passmartshop.com/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 min-h-11 px-3 md:px-4 py-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 rounded-lg transition-colors border border-orange-500/30 shrink-0"
          >
            <Store size={16} className="md:hidden" />
            <span className="text-sm font-medium hidden sm:inline">
              View Store
            </span>
            <span className="text-sm font-medium sm:hidden">Store</span>
            <ChevronRight size={16} className="hidden sm:block" />
          </a>
        </header>

        <main className="flex-1 overflow-auto bg-slate-950">
          <div
            className="p-4 md:p-6 lg:p-8"
            style={{
              paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
            }}
          >
            {children}
          </div>
        </main>
      </div>

    </div>
  );
}
