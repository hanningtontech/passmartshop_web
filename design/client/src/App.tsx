import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense } from "react";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { CartProvider } from "./contexts/CartContext";
import { BehaviorProvider } from "./contexts/BehaviorContext";
import { AuthProvider } from "./contexts/AuthContext";
import { SettingsProvider } from "./contexts/SettingsContext";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Layout from "./components/Layout";
import AnalyticsListener from "./components/AnalyticsListener";

const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Terms = lazy(() => import("./pages/Terms"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));
const ShippingPolicy = lazy(() => import("./pages/ShippingPolicy"));
const TrackOrder = lazy(() => import("./pages/TrackOrder"));
const FlashSale = lazy(() => import("./pages/FlashSale"));
const Account = lazy(() => import("./pages/Account"));
const AdminApp = lazy(() => import("./pages/Admin/AdminApp"));

function StoreRouter() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/home"} component={Home} />
      <Route path={"/shop"} component={Shop} />
      <Route path={"/product/:id"} component={ProductDetail} />
      <Route path={"/cart"} component={Cart} />
      <Route path={"/checkout"} component={Checkout} />
      <Route path={"/flash-sale"} component={FlashSale} />
      <Route path={"/track-order"} component={TrackOrder} />
      <Route path={"/account"} component={Account} />
      <Route path={"/about"} component={About} />
      <Route path={"/contact"} component={Contact} />
      <Route path={"/privacy-policy"} component={PrivacyPolicy} />
      <Route path={"/terms"} component={Terms} />
      <Route path={"/refund-policy"} component={RefundPolicy} />
      <Route path={"/shipping-policy"} component={ShippingPolicy} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppShell() {
  const [location] = useLocation();
  const isAdmin = location === "/admin" || location.startsWith("/admin/");

  if (isAdmin) {
    return <Suspense fallback={<div className="p-10 text-center text-stone-600">Loading the admin</div>}><AdminApp /></Suspense>;
  }

  return (
    <Layout>
      <Suspense fallback={<div className="min-h-[80vh]" />}><StoreRouter /></Suspense>
    </Layout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <CartProvider>
          <BehaviorProvider>
            <AuthProvider>
              <SettingsProvider>
              <TooltipProvider>
                <Toaster position="top-center" />
                <AnalyticsListener />
                <AppShell />
              </TooltipProvider>
              </SettingsProvider>
            </AuthProvider>
          </BehaviorProvider>
        </CartProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
