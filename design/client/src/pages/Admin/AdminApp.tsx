import { Redirect, Route, Switch } from "wouter";
import RequireAdmin from "@/components/RequireAdmin";
import { usePageMeta } from "@/hooks/usePageMeta";
import NotFound from "@/pages/NotFound";
import Categories from "./Categories";
import CategoryForm from "./CategoryForm";
import Dashboard from "./Dashboard";
import ImportExport from "./ImportExport";
import OrderDetail from "./OrderDetail";
import Orders from "./Orders";
import ProductForm from "./ProductForm";
import Products from "./Products";
import ProductTypeFields from "./ProductTypeFields";
import ProductTypes from "./ProductTypes";
import Reviews from "./Reviews";
import Ads from "./studio/Ads";
import Create from "./studio/Create";
import Design from "./studio/Design";

export default function AdminApp() {
  usePageMeta({ title: "Admin", description: "Passmartshop admin", canonicalPath: "/admin", robots: "noindex, nofollow" });
  return (
    <RequireAdmin>
      <Switch>
        <Route path="/admin" component={Dashboard} />
        <Route path="/admin/login"><Redirect to="/admin" /></Route>
        <Route path="/admin/orders" component={Orders} />
        <Route path="/admin/orders/:id" component={OrderDetail} />
        <Route path="/admin/products" component={Products} />
        <Route path="/admin/products/add" component={ProductForm} />
        <Route path="/admin/products/:id/edit" component={ProductForm} />
        <Route path="/admin/categories" component={Categories} />
        <Route path="/admin/categories/add" component={CategoryForm} />
        <Route path="/admin/categories/:id/edit" component={CategoryForm} />
        <Route path="/admin/reviews" component={Reviews} />
        <Route path="/admin/design" component={Design} />
        <Route path="/admin/ads" component={Ads} />
        <Route path="/admin/create" component={Create} />
        <Route path="/admin/product-types" component={ProductTypes} />
        <Route path="/admin/product-types/:id/fields" component={ProductTypeFields} />
        <Route path="/admin/import-export" component={ImportExport} />
        <Route component={NotFound} />
      </Switch>
    </RequireAdmin>
  );
}
