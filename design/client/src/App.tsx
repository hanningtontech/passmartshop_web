import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Redirect, Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { CartProvider } from "./contexts/CartContext";
import { BehaviorProvider } from "./contexts/BehaviorContext";
import { AuthProvider } from "./contexts/AuthContext";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import About from "./pages/About";
import Contact from "./pages/Contact";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Terms from "./pages/Terms";
import RefundPolicy from "./pages/RefundPolicy";
import ShippingPolicy from "./pages/ShippingPolicy";
import TrackOrder from "./pages/TrackOrder";
import FlashSale from "./pages/FlashSale";
import Layout from "./components/Layout";
import Account from "./pages/Account";
import AnalyticsListener from "./components/AnalyticsListener";
import AdminGate from "./components/AdminGate";
import AdminDashboard from "./pages/Admin/Dashboard";
import AdminCategories from "./pages/Admin/Categories";
import AdminCategoryForm from "./pages/Admin/CategoryForm";
import AdminProducts from "./pages/Admin/Products";
import AdminProductForm from "./pages/Admin/ProductForm";
import AdminProductTypes from "./pages/Admin/ProductTypes";
import AdminProductTypeFields from "./pages/Admin/ProductTypeFields";
import AdminImportExport from "./pages/Admin/ImportExport";
import AdminOrders from "./pages/Admin/Orders";
import AdminOrderDetail from "./pages/Admin/OrderDetail";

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

function AdminRouter() {
  return (
    <AdminGate>
      <Switch>
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/admin/login">
          <Redirect to="/admin" />
        </Route>
        <Route path="/admin/categories" component={AdminCategories} />
        <Route path="/admin/categories/add" component={AdminCategoryForm} />
        <Route
          path="/admin/categories/:id/edit"
          component={AdminCategoryForm}
        />
        <Route path="/admin/products" component={AdminProducts} />
        <Route path="/admin/products/add" component={AdminProductForm} />
        <Route
          path="/admin/products/:id/edit"
          component={AdminProductForm}
        />
        <Route path="/admin/orders" component={AdminOrders} />
        <Route path="/admin/orders/:id" component={AdminOrderDetail} />
        <Route path="/admin/product-types" component={AdminProductTypes} />
        <Route
          path="/admin/product-types/:id/fields"
          component={AdminProductTypeFields}
        />
        <Route path="/admin/import-export" component={AdminImportExport} />
        <Route component={NotFound} />
      </Switch>
    </AdminGate>
  );
}

function AppShell() {
  const [location] = useLocation();
  const isAdmin = location === "/admin" || location.startsWith("/admin/");

  if (isAdmin) {
    return <AdminRouter />;
  }

  return (
    <Layout>
      <StoreRouter />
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
              <TooltipProvider>
                <Toaster />
                <AnalyticsListener />
                <AppShell />
              </TooltipProvider>
            </AuthProvider>
          </BehaviorProvider>
        </CartProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
