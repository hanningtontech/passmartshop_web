import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { ChevronLeft, Eye, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import AdminLayout from '@/components/AdminLayout'
import { toast } from 'sonner'
import { db, collection, isFirebaseConfigured } from '@/lib/firebase'
import { getDocs } from 'firebase/firestore'
import type {
  FirestoreOrder,
  OrderFulfillmentStatus,
  OrderPaymentStatus,
  OrderPaymentMethod,
} from '@/types/order'
import {
  FULFILLMENT_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
  normalizeFulfillmentStatus,
  normalizePaymentStatus,
} from '@/types/order'

function paymentStatusBadge(status: OrderPaymentStatus) {
  const base = 'px-2 py-1 rounded-full text-xs font-medium'
  const label = PAYMENT_STATUS_LABEL[status] ?? status
  switch (status) {
    case 'awaiting_verification':
      return <span className={`${base} bg-amber-500/20 text-amber-400 border border-amber-500/40`}>{label}</span>
    case 'completed':
      return <span className={`${base} bg-green-500/20 text-green-400 border border-green-500/40`}>{label}</span>
    case 'failed':
      return <span className={`${base} bg-red-500/20 text-red-400 border border-red-500/40`}>{label}</span>
    case 'refunded':
      return <span className={`${base} bg-gray-500/20 text-gray-400 border border-gray-500/40`}>{label}</span>
    default:
      return <span className={`${base} bg-gray-600/30 text-gray-300 border border-gray-500/40`}>{label}</span>
  }
}

function fulfillmentStatusBadge(status: OrderFulfillmentStatus) {
  const base = 'px-2 py-1 rounded-full text-xs font-medium'
  const label = FULFILLMENT_STATUS_LABEL[status] ?? status
  switch (status) {
    case 'processing':
      return <span className={`${base} bg-blue-500/20 text-blue-300 border border-blue-500/40`}>{label}</span>
    case 'shipped':
      return <span className={`${base} bg-indigo-500/20 text-indigo-300 border border-indigo-500/40`}>{label}</span>
    case 'delivered':
      return <span className={`${base} bg-green-500/20 text-green-400 border border-green-500/40`}>{label}</span>
    case 'cancelled':
      return <span className={`${base} bg-red-500/20 text-red-400 border border-red-500/40`}>{label}</span>
    default:
      return <span className={`${base} bg-gray-600/30 text-gray-300 border border-gray-500/40`}>{label}</span>
  }
}

function paymentMethodBadge(method: OrderPaymentMethod) {
  const base = 'px-2 py-1 rounded-full text-xs font-medium'
  if (method === 'M-Pesa') return <span className={`${base} bg-orange-500/20 text-orange-400 border border-orange-500/40`}>M-Pesa</span>
  return <span className={`${base} bg-blue-500/20 text-blue-400 border border-blue-500/40`}>Cash on Delivery</span>
}

export default function AdminOrders() {
  const [orders, setOrders] = useState<(FirestoreOrder & { id: string })[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 30

  const loadOrders = () => {
    if (!isFirebaseConfigured) {
      setLoading(false)
      setLoadError('Firebase is not configured.')
      return
    }
    setLoading(true)
    setLoadError(null)
    getDocs(collection(db, 'orders'))
      .then((snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FirestoreOrder, 'id'>),
        })) as (FirestoreOrder & { id: string })[]
        list.sort((a, b) => {
          const at = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0
          const bt = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0
          return bt - at
        })
        setOrders(list)
        setPage(1)
      })
      .catch((err) => {
        console.error('Failed to load orders:', err)
        setOrders([])
        const message = err?.message ?? String(err)
        setLoadError(message)
        toast.error('Could not load orders. See console for details.')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadOrders()
  }, [])

  const totalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * PAGE_SIZE
  const pagedOrders = orders.slice(start, start + PAGE_SIZE)

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Link href="/admin">
              <Button variant="ghost" className="text-slate-400 hover:text-white hover:bg-slate-800/50 min-h-11 shrink-0">
                <ChevronLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div className="min-w-0">
              <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">Orders</h1>
              <p className="text-slate-400 text-sm md:text-base mt-0.5">Manage M-Pesa and Cash on Delivery orders</p>
            </div>
          </div>
          <Button variant="outline" onClick={loadOrders} disabled={loading} className="border-slate-600 text-slate-300 hover:bg-slate-700 min-h-11 w-full sm:w-auto shrink-0">
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {loadError && (
          <div className="rounded-lg border border-amber-600/50 bg-amber-500/10 px-4 py-3 text-amber-200 text-sm">
            <strong>Could not load orders.</strong> {loadError}
            <p className="mt-2 text-amber-200/80">
              This admin reads from Firestore collection <code className="bg-black/20 px-1 rounded">orders</code> (project: passmartshop). If the shop saves orders to a different place (e.g. tRPC/MySQL), they will not appear here. See <code className="bg-black/20 px-1 rounded">ORDERS_FIRESTORE.md</code> in this project.
            </p>
          </div>
        )}

        {!loading && !loadError && orders.length === 0 && (
          <div className="rounded-lg border border-orange-500/50 bg-orange-500/10 px-4 py-4 text-orange-200 text-sm">
            <strong className="block mb-2">Why are no orders showing?</strong>
            <p className="mb-2">This admin only shows orders that are saved in <strong>Firestore</strong>, collection <code className="bg-black/20 px-1 rounded">orders</code>, project <code className="bg-black/20 px-1 rounded">passmartshop</code>.</p>
            <p className="mb-2 font-medium">Checklist:</p>
            <ol className="list-decimal list-inside space-y-1 text-orange-200/90">
              <li>Open Firebase Console → project <strong>passmartshop</strong> → Firestore. Do you see an <strong>orders</strong> collection with documents?</li>
              <li>If <strong>no</strong>: the shop is not writing orders to Firestore. In the <strong>shop (storefront)</strong> project, after checkout succeeds you must call <code className="bg-black/20 px-1 rounded">{'addDoc(collection(db, \'orders\'), orderData)'}</code> with the same Firebase project. See <strong>STOREFRONT_ADD_ORDER_TO_FIRESTORE.md</strong> in this repo for copy-paste code.</li>
              <li>If <strong>yes</strong> but admin still empty: ensure the shop uses the same Firebase config (same <code className="bg-black/20 px-1 rounded">projectId: "passmartshop"</code>).</li>
            </ol>
          </div>
        )}

        {/* Mobile cards */}
        <div className="md:hidden space-y-3">
          {loading ? (
            [...Array(4)].map((_, i) => (
              <div key={i} className="rounded-xl border border-slate-700 bg-slate-800/80 p-4">
                <Skeleton className="h-16 w-full bg-slate-700" />
              </div>
            ))
          ) : orders.length > 0 ? (
            pagedOrders.map((order) => {
              const status = normalizePaymentStatus(order.paymentStatus)
              const fulfillment = normalizeFulfillmentStatus(order.status)
              const needsAttention = order.paymentMethod === 'M-Pesa' && status === 'awaiting_verification'
              return (
                <article
                  key={order.id}
                  className={`rounded-xl border border-slate-700 bg-slate-800/80 p-4 space-y-3 ${needsAttention ? 'border-l-4 border-l-amber-500' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-white font-semibold truncate">
                        {order.orderNumber ?? order.id?.slice(0, 8) ?? '—'}
                      </p>
                      <p className="text-slate-400 text-sm mt-0.5 truncate">
                        {order.customerName ?? order.customerEmail ?? order.customerPhone ?? '—'}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {fulfillmentStatusBadge(fulfillment)}
                      {paymentStatusBadge(status)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    {paymentMethodBadge(order.paymentMethod)}
                    <span className="text-slate-300 font-medium">
                      KSh{' '}
                      {typeof order.total === 'number' ? order.total.toLocaleString('en-KE') : order.total ?? '—'}
                    </span>
                  </div>
                  <Link href={`/admin/orders/${order.id}`}>
                    <Button variant="outline" className="w-full min-h-11 bg-slate-700 hover:bg-slate-600 border-slate-600 text-slate-200">
                      <Eye className="h-4 w-4 mr-2" />
                      View order
                    </Button>
                  </Link>
                </article>
              )
            })
          ) : (
            <p className="text-center text-slate-400 py-8">No orders yet.</p>
          )}
        </div>

        <div className="hidden md:block bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700 border-b border-slate-600">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Order</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Customer</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Total</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Payment method</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Fulfillment</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Payment status</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-slate-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i}>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-24 bg-slate-700" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-32 bg-slate-700" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-16 bg-slate-700" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-20 bg-slate-700" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-20 bg-slate-700" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-28 bg-slate-700" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-20 bg-slate-700" /></td>
                    </tr>
                  ))
                ) : orders.length > 0 ? (
                  pagedOrders.map((order) => {
                    const status = normalizePaymentStatus(order.paymentStatus)
                    const fulfillment = normalizeFulfillmentStatus(order.status)
                    const needsAttention = order.paymentMethod === 'M-Pesa' && status === 'awaiting_verification'
                    return (
                      <tr
                        key={order.id}
                        className={`hover:bg-slate-700/80 transition ${needsAttention ? 'bg-amber-500/5 border-l-4 border-l-amber-500' : ''}`}
                      >
                        <td className="px-6 py-4 text-white font-medium">
                          {order.orderNumber ?? order.id?.slice(0, 8) ?? '—'}
                        </td>
                        <td className="px-6 py-4 text-slate-300">
                          {order.customerName ?? order.customerEmail ?? order.customerPhone ?? '—'}
                        </td>
                        <td className="px-6 py-4 text-slate-300">
                          KSh {typeof order.total === 'number' ? order.total.toLocaleString('en-KE') : order.total ?? '—'}
                        </td>
                        <td className="px-6 py-4">{paymentMethodBadge(order.paymentMethod)}</td>
                        <td className="px-6 py-4">{fulfillmentStatusBadge(fulfillment)}</td>
                        <td className="px-6 py-4">{paymentStatusBadge(status)}</td>
                        <td className="px-6 py-4 text-right">
                          <Link href={`/admin/orders/${order.id}`}>
                            <Button variant="outline" className="min-h-11 bg-slate-700 hover:bg-slate-600 border-slate-600 text-slate-300">
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <p className="text-slate-400">No orders yet.</p>
                      <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto">
                        This admin reads from Firestore <strong>orders</strong> (project: passmartshop). The storefront must write each new order to that collection for it to appear here.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {!loading && !loadError && orders.length > PAGE_SIZE && (
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-gray-500">
              Showing <span className="text-gray-300 font-medium">{start + 1}</span>–
              <span className="text-gray-300 font-medium">{Math.min(start + PAGE_SIZE, orders.length)}</span> of{' '}
              <span className="text-gray-300 font-medium">{orders.length}</span>
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-gray-700 text-gray-300 hover:bg-gray-800"
                onClick={() => setPage(1)}
                disabled={safePage === 1}
              >
                First
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-gray-700 text-gray-300 hover:bg-gray-800"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
              >
                Prev
              </Button>
              <span className="text-xs text-gray-400 px-2">
                Page <span className="text-gray-200 font-medium">{safePage}</span> /{' '}
                <span className="text-gray-200 font-medium">{totalPages}</span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-gray-700 text-gray-300 hover:bg-gray-800"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
              >
                Next
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-gray-700 text-gray-300 hover:bg-gray-800"
                onClick={() => setPage(totalPages)}
                disabled={safePage === totalPages}
              >
                Last
              </Button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
