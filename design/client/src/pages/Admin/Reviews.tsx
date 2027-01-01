import { useQuery } from "@tanstack/react-query";
import { collection, deleteDoc, doc, getDocs } from "firebase/firestore";
import { Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";
import AdminLayout, { PageTitle } from "@/components/AdminLayout";
import { millis, useShopData } from "@/hooks/useShopData";
import { db } from "@/lib/firebase";

export default function Reviews() {
  const shop = useShopData();
  const reviews = useQuery({
    queryKey: ["admin", "reviews"],
    queryFn: async () => (await getDocs(collection(db, "reviews"))).docs.map((d) => { const r = d.data(); return { id: d.id, productId: String(r.productId ?? ""), rating: Number(r.rating) || 0, comment: String(r.comment ?? ""), name: String(r.username || r.authorName || "Anonymous"), at: millis(r.createdAt) }; }).sort((a, b) => b.at - a.at),
  });
  const remove = async (id: string) => {
    if (!window.confirm("Delete this review for good?")) return;
    try {
      await deleteDoc(doc(db, "reviews", id));
      toast.success("Review deleted");
      void reviews.refetch();
    } catch {
      toast.error("The review was not deleted.");
    }
  };
  return (
    <AdminLayout>
      <PageTitle title="Reviews" />
      {reviews.isError ? <div className="rounded-2xl bg-red-100 p-5 text-red-900">The reviews did not load.</div> : reviews.isLoading ? <div className="h-40 animate-pulse rounded-2xl bg-stone-200" /> : !reviews.data?.length ? <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-stone-600">No reviews yet.</div> : (
        <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {reviews.data.map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-4 p-4 md:px-5">
              <div className="min-w-0">
                <span className="flex flex-wrap items-center gap-2 text-sm"><span className="inline-flex" aria-label={`${r.rating} stars`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`h-4 w-4 ${n <= r.rating ? "fill-amber-400 text-amber-400" : "text-stone-300"}`} />)}</span><b>{r.name}</b>{r.at > 0 && <span className="text-stone-500">{new Date(r.at).toLocaleDateString("en-KE")}</span>}</span>
                <Link href={`/product/${r.productId}`} className="mt-1 block text-sm text-orange-700 hover:underline">{shop.byProductId.get(r.productId)?.name ?? "Product no longer in the shop"}</Link>
                {r.comment && <p className="mt-1 whitespace-pre-line text-stone-700">{r.comment}</p>}
              </div>
              <button type="button" onClick={() => void remove(r.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-stone-600 hover:bg-red-50 hover:text-red-700" aria-label="Delete this review"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </AdminLayout>
  );
}
