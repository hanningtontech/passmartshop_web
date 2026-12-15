import { useState } from "react";
import { Search, Package, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/hooks/usePageMeta";
import { trpc } from "@/lib/trpc";
import { formatCurrency } from "@/lib/imageUtils";
import { STORE_PHONE, STORE_PHONE_E164 } from "@/config/site";

export default function TrackOrder() {
  usePageMeta({
    title: "Track Order",
    description: "Track your Passmartshop order with order number and phone.",
    canonicalPath: "/track-order",
  });
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [submitted, setSubmitted] = useState<{ orderNumber: string; phone: string } | null>(
    null
  );

  const trackQuery = trpc.orders.track.useQuery(
    {
      orderNumber: submitted?.orderNumber ?? "",
      phone: submitted?.phone ?? "",
    },
    {
      enabled: Boolean(submitted?.orderNumber && submitted?.phone),
      retry: false,
    }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const on = orderNumber.trim();
    const ph = phone.trim();
    if (!on || !ph) return;
    setSubmitted({ orderNumber: on, phone: ph });
  };

  const result = trackQuery.data;

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-8">
      <div className="container mx-auto px-4 py-10 max-w-md">
        <h1 className="text-2xl md:text-3xl font-bold mb-2">Track Your Order</h1>
        <p className="text-gray-600 mb-8 text-sm md:text-base">
          Enter your order number and the phone you used at checkout.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Order number *
            </label>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. PSM-1797336318711-O9HVFMNXH"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone *
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="07xx xxx xxx"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              required
            />
          </div>
          <Button
            type="submit"
            className="w-full h-11 bg-orange-500 hover:bg-orange-600 text-white"
            disabled={trackQuery.isFetching}
          >
            <Search className="h-4 w-4 mr-2 inline" />
            {trackQuery.isFetching ? "Looking up…" : "Track Order"}
          </Button>
        </form>

        {submitted && trackQuery.isError && (
          <div className="mt-6 p-4 bg-red-50 border border-red-100 rounded-lg flex gap-3">
            <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">
              We couldn&apos;t reach the server. Check your connection and try again, or WhatsApp{" "}
              {STORE_PHONE}.
            </p>
          </div>
        )}

        {submitted && !trackQuery.isFetching && trackQuery.isSuccess && !result && (
          <div className="mt-6 p-4 bg-amber-50 border border-amber-100 rounded-lg flex gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-900">
              <p className="font-medium">No matching order</p>
              <p className="mt-1">
                Check the order number and phone. Need help?{" "}
                <a
                  className="text-orange-600 underline"
                  href={`https://wa.me/${STORE_PHONE_E164.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp us
                </a>
                .
              </p>
            </div>
          </div>
        )}

        {result && (
          <div className="mt-6 p-5 bg-white border border-gray-200 rounded-xl shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <Package className="h-6 w-6 text-orange-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-gray-900">
                  Order {result.orderNumber}
                </p>
                <p className="text-sm text-gray-600 mt-0.5">
                  Status:{" "}
                  <span className="font-semibold capitalize text-orange-600">
                    {result.status}
                  </span>
                  {result.paymentStatus ? (
                    <>
                      {" "}
                      · Payment:{" "}
                      <span className="capitalize">{String(result.paymentStatus).replace(/_/g, " ")}</span>
                    </>
                  ) : null}
                </p>
              </div>
            </div>

            <div className="text-sm text-gray-700 space-y-1 border-t border-gray-100 pt-3">
              <p>
                <span className="text-gray-500">Name:</span> {result.customerName}
              </p>
              {result.shippingCity || result.shippingAddress ? (
                <p>
                  <span className="text-gray-500">Delivery:</span>{" "}
                  {[result.shippingAddress, result.shippingCity].filter(Boolean).join(" · ")}
                </p>
              ) : null}
              <p>
                <span className="text-gray-500">Total:</span> KSh{" "}
                {formatCurrency(Number(result.total))}
                {result.paymentMethod ? ` · ${result.paymentMethod}` : ""}
              </p>
            </div>

            {Array.isArray(result.items) && result.items.length > 0 && (
              <ul className="border-t border-gray-100 pt-3 space-y-2">
                {result.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between text-sm gap-3">
                    <span className="text-gray-800">
                      {item.productName} × {item.quantity}
                    </span>
                    <span className="font-medium whitespace-nowrap">
                      KSh {formatCurrency(Number(item.price) * Number(item.quantity))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
