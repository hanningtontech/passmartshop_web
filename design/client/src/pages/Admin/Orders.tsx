import { useState } from "react";
import { Link } from "wouter";
import { RefreshCw } from "lucide-react";
import AdminLayout, { PageTitle } from "@/components/AdminLayout";
import { useOrders } from "@/hooks/useOrders";
import { formatCurrency } from "@/lib/imageUtils";
import { FULFILLMENT_STATUS_LABEL, OrderFulfillmentStatus, OrderPaymentStatus, PAYMENT_STATUS_LABEL } from "@/types/order";
import { button, input } from "./studio/fields";

const STEP: Record<OrderFulfillmentStatus, string> = { pending: "bg-amber-100 text-amber-900", processing: "bg-blue-100 text-blue-900", shipped: "bg-blue-100 text-blue-900", delivered: "bg-green-100 text-green-900", cancelled: "bg-stone-200 text-stone-700" };
const PAID: Record<OrderPaymentStatus, string> = { pending: "bg-stone-200 text-stone-700", awaiting_verification: "bg-amber-100 text-amber-900", completed: "bg-green-100 text-green-900", failed: "bg-red-100 text-red-900", refunded: "bg-stone-200 text-stone-700" };
const pill = "whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold";
export const StepPill = ({ step }: { step: OrderFulfillmentStatus }) => <span className={`${pill} ${STEP[step]}`}>{step === "pending" ? "New" : FULFILLMENT_STATUS_LABEL[step]}</span>;
export const PaidPill = ({ paid }: { paid: OrderPaymentStatus }) => <span className={`${pill} ${PAID[paid]}`}>{paid === "pending" ? "Not paid yet" : paid === "awaiting_verification" ? "Check M-Pesa" : paid === "completed" ? "Paid" : PAYMENT_STATUS_LABEL[paid]}</span>;

export default function Orders() {
  const orders = useOrders();
  const [q, setQ] = useState("");
  const [step, setStep] = useState("");
  const list = (orders.data ?? []).filter((o) => (!step || (step === "money" ? o.paid === "awaiting_verification" : o.step === step)) && (!q || `${o.orderNumber} ${o.customerName} ${o.customerPhone} ${o.items.map((i) => i.productName ?? i.name).join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <AdminLayout>
      <PageTitle title="Orders"><button type="button" className={button} onClick={() => void orders.refetch()} disabled={orders.isFetching}><RefreshCw className={`h-4 w-4 ${orders.isFetching ? "animate-spin" : ""}`} />Refresh</button></PageTitle>
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_14rem]">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone, order number or product" aria-label="Search orders" className={input} />
        <select value={step} onChange={(e) => setStep(e.target.value)} aria-label="Show" className={input}><option value="">All orders</option><option value="money">M-Pesa to check</option>{Object.entries(FULFILLMENT_STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{v === "pending" ? "New" : l}</option>)}</select>
      </div>
      {orders.isError ? <div className="rounded-2xl bg-red-100 p-5 text-red-900">The orders did not load. Press Refresh, or sign in again.</div>
        : orders.isLoading ? <div className="h-64 animate-pulse rounded-2xl bg-stone-200" />
        : !list.length ? <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-stone-600">{orders.data?.length ? "No orders match." : "No orders yet."}</div>
        : (
          <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {list.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="grid gap-x-4 gap-y-2 p-4 hover:bg-orange-50 md:grid-cols-[1.3fr_1.6fr_auto_7rem] md:items-center md:px-5">
                  <span className="min-w-0"><b className="block truncate">{o.customerName || "No name"}</b><span className="text-sm text-stone-600">{o.customerPhone}</span></span>
                  <span className="min-w-0 text-sm text-stone-700"><span className="line-clamp-1">{o.items.map((i) => `${i.quantity} × ${i.productName ?? i.name}`).join(", ")}</span><span className="text-xs text-stone-500">{o.at ? new Date(o.at).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}{o.shippingCity ? `, ${o.shippingCity}` : ""}</span></span>
                  <span className="flex flex-wrap gap-1.5"><StepPill step={o.step} /><PaidPill paid={o.paid} /></span>
                  <b className="md:text-right">KSh {formatCurrency(o.total)}</b>
                </Link>
              </li>
            ))}
          </ul>
        )}
    </AdminLayout>
  );
}
