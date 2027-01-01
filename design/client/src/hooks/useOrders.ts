import { useQuery } from "@tanstack/react-query";
import { collection, getDocs } from "firebase/firestore";
import { millis } from "@/hooks/useShopData";
import { db } from "@/lib/firebase";
import { FirestoreOrder, normalizeFulfillmentStatus, normalizePaymentStatus } from "@/types/order";

/** All orders, newest first. Admin only: the database refuses everyone else. */
export function useOrders() {
  return useQuery({
    queryKey: ["admin", "orders"],
    queryFn: async () => {
      const snap = await getDocs(collection(db, "orders"));
      return snap.docs
        .map((d) => {
          const o = d.data() as FirestoreOrder;
          return { ...o, id: d.id, at: millis(o.createdAt), step: normalizeFulfillmentStatus(o.status), paid: normalizePaymentStatus(o.paymentStatus), total: Number(o.total) || 0, items: o.items ?? [] };
        })
        .sort((a, b) => b.at - a.at);
    },
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}
