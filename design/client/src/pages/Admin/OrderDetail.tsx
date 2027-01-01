import { useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { useParams, Link } from 'wouter'
import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import AdminLayout from '@/components/AdminLayout'
import { toast } from 'sonner'
import { db, doc, serverTimestamp, isFirebaseConfigured } from '@/lib/firebase'
import { getDoc, updateDoc, setDoc } from 'firebase/firestore'
import type {
  FirestoreOrder,
  OrderFulfillmentStatus,
  OrderPaymentStatus,
} from '@/types/order'
import {
  FULFILLMENT_STATUSES,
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
      return <span className={`${base} bg-amber-500/20 text-amber-800 border border-amber-500/40`}>{label}</span>
    case 'completed':
      return <span className={`${base} bg-green-500/20 text-green-800 border border-green-500/40`}>{label}</span>
    case 'failed':
      return <span className={`${base} bg-red-500/20 text-red-700 border border-red-500/40`}>{label}</span>
    case 'refunded':
      return <span className={`${base} bg-gray-500/20 text-stone-600 border border-stone-300`}>{label}</span>
    default:
      return <span className={`${base} bg-stone-200 text-stone-700 border border-stone-300`}>{label}</span>
  }
}

function fulfillmentStatusBadge(status: OrderFulfillmentStatus) {
  const base = 'px-2 py-1 rounded-full text-xs font-medium'
  const label = FULFILLMENT_STATUS_LABEL[status] ?? status
  switch (status) {
    case 'processing':
      return <span className={`${base} bg-blue-500/20 text-blue-800 border border-blue-500/40`}>{label}</span>
    case 'shipped':
      return <span className={`${base} bg-indigo-500/20 text-indigo-800 border border-indigo-500/40`}>{label}</span>
    case 'delivered':
      return <span className={`${base} bg-green-500/20 text-green-800 border border-green-500/40`}>{label}</span>
    case 'cancelled':
      return <span className={`${base} bg-red-500/20 text-red-700 border border-red-500/40`}>{label}</span>
    default:
      return <span className={`${base} bg-stone-200 text-stone-700 border border-stone-300`}>{label}</span>
  }
}

export default function OrderDetail() {
  const queryClient = useQueryClient()
  const params = useParams<{ id?: string }>()
  const id = params?.id
  const [order, setOrder] = useState<(FirestoreOrder & { id: string }) | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [verifyDialogOpen, setVerifyDialogOpen] = useState(false)
  const [mpesaAdminId, setMpesaAdminId] = useState('')

  const loadOrder = () => {
    if (!id || !isFirebaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    getDoc(doc(db, 'orders', id))
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data() as Omit<FirestoreOrder, 'id'>
          setOrder({
            id: snap.id,
            ...d,
            paymentStatus: normalizePaymentStatus(d.paymentStatus),
          } as FirestoreOrder & { id: string })
        } else {
          setOrder(null)
        }
      })
      .catch(() => setOrder(null))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadOrder()
  }, [id])

  /** What the customer sees under "Track my order": only the step and the payment, no names. */
  const tellCustomer = async (step: Record<string, string>) => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
    if (!order?.orderNumber) return
    await setDoc(doc(db, 'tracking', order.orderNumber), { ...step, updatedAt: serverTimestamp() }, { merge: true }).catch(() =>
      toast.error('Saved, but the customer still sees the old step.')
    )
  }

  const updatePaymentStatus = async (
    newStatus: OrderPaymentStatus,
    mpesaAdminTransactionId?: string
  ) => {
    if (!id || !isFirebaseConfigured) return
    setUpdating(true)
    try {
      const payload: Record<string, unknown> = {
        paymentStatus: newStatus,
        updatedAt: serverTimestamp(),
      }
      if (mpesaAdminTransactionId !== undefined && mpesaAdminTransactionId !== '') {
        payload.mpesaAdminTransactionId = mpesaAdminTransactionId
      }
      await updateDoc(doc(db, 'orders', id), payload)
      await tellCustomer({ paymentStatus: newStatus })
      toast.success('Payment status updated')
      setVerifyDialogOpen(false)
      setMpesaAdminId('')
      loadOrder()
    } catch {
      toast.error('Failed to update payment status')
    } finally {
      setUpdating(false)
    }
  }

  const handleVerifyMpesa = () => {
    setVerifyDialogOpen(true)
  }

  const handleConfirmVerify = () => {
    updatePaymentStatus('completed', mpesaAdminId.trim() || undefined)
  }

  const handleMarkFailed = () => {
    if (!confirm('Mark this payment as failed?')) return
    updatePaymentStatus('failed')
  }

  const handleCodPaid = () => {
    if (!confirm('Mark this order as paid on delivery?')) return
    updatePaymentStatus('completed')
  }

  const handleCodNotPaid = () => {
    if (!confirm('Mark as not paid (payment failed)?')) return
    updatePaymentStatus('failed')
  }

  const updateFulfillmentStatus = async (newStatus: OrderFulfillmentStatus) => {
    if (!id || !isFirebaseConfigured) return
    if (newStatus === 'cancelled' && !confirm('Cancel this order?')) return
    setUpdating(true)
    try {
      await updateDoc(doc(db, 'orders', id), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      })
      await tellCustomer({ status: newStatus })
      toast.success(`Order marked as ${FULFILLMENT_STATUS_LABEL[newStatus]}`)
      loadOrder()
    } catch {
      toast.error('Failed to update order status')
    } finally {
      setUpdating(false)
    }
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="text-stone-600">Loading order...</div>
      </AdminLayout>
    )
  }

  if (!order) {
    return (
      <AdminLayout>
        <div className="space-y-4">
          <p className="text-stone-600">Order not found.</p>
          <Link href="/admin/orders">
            <Button variant="outline" className="border-stone-300 text-stone-700">Back to Orders</Button>
          </Link>
        </div>
      </AdminLayout>
    )
  }

  const isMpesaAwaiting = order.paymentMethod === 'M-Pesa' && order.paymentStatus === 'awaiting_verification'
  const isCod = order.paymentMethod === 'Cash on Delivery'
  const currency = 'KSh'
  const total = typeof order.total === 'number' ? order.total : 0
  const fulfillment = normalizeFulfillmentStatus(order.status)

  return (
    <AdminLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/admin/orders">
            <Button variant="ghost" size="sm" className="text-stone-600 hover:text-stone-900 hover:bg-white">
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-stone-900 tracking-tight">
              Order {order.orderNumber ?? order.id?.slice(0, 8) ?? id}
            </h1>
            <p className="text-stone-600 mt-1">Payment and order details</p>
          </div>
        </div>

        {/* Fulfillment */}
        <div className="bg-white rounded-lg p-6 border border-stone-200 space-y-4">
          <h2 className="text-lg font-semibold text-stone-900">Order status</h2>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-stone-500">Current:</span>
            {fulfillmentStatusBadge(fulfillment)}
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label className="text-sm text-stone-600 shrink-0" htmlFor="fulfillment-status">
              Update fulfillment
            </label>
            <select
              id="fulfillment-status"
              value={fulfillment}
              disabled={updating}
              onChange={(e) => void updateFulfillmentStatus(e.target.value as OrderFulfillmentStatus)}
              className="admin-input max-w-xs"
            >
              {FULFILLMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {FULFILLMENT_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {(['processing', 'shipped', 'delivered'] as OrderFulfillmentStatus[]).map((s) => (
              <Button
                key={s}
                type="button"
                size="sm"
                disabled={updating || fulfillment === s}
                onClick={() => void updateFulfillmentStatus(s)}
                className="bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-300"
              >
                Mark {FULFILLMENT_STATUS_LABEL[s]}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={updating || fulfillment === 'cancelled'}
              onClick={() => void updateFulfillmentStatus('cancelled')}
              className="border-red-600 text-red-700 hover:bg-red-500/10"
            >
              Cancel order
            </Button>
          </div>
        </div>

        {/* Payment Details */}
        <div className="bg-white rounded-lg p-6 border border-stone-200 space-y-4">
          <h2 className="text-lg font-semibold text-stone-900">Payment Details</h2>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <dt className="text-sm text-stone-500">Payment method</dt>
              <dd className="text-stone-900 font-medium mt-0.5">
                {order.paymentMethod === 'M-Pesa' ? 'M-Pesa' : 'Cash on Delivery'}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-stone-500">Payment status</dt>
              <dd className="mt-0.5">{paymentStatusBadge(order.paymentStatus)}</dd>
            </div>
            {order.paymentMethod === 'M-Pesa' && order.mpesaTransactionCode && (
              <div>
                <dt className="text-sm text-stone-500">M-Pesa transaction code (from customer)</dt>
                <dd className="text-stone-900 font-mono mt-0.5">{order.mpesaTransactionCode}</dd>
              </div>
            )}
            {order.mpesaAdminTransactionId && (
              <div>
                <dt className="text-sm text-stone-500">M-Pesa transaction ID (verified by admin)</dt>
                <dd className="text-stone-900 font-mono mt-0.5">{order.mpesaAdminTransactionId}</dd>
              </div>
            )}
            <div>
              <dt className="text-sm text-stone-500">Total amount due</dt>
              <dd className="text-stone-900 font-semibold mt-0.5">{currency} {total.toLocaleString('en-KE')}</dd>
            </div>
          </dl>

          {/* M-Pesa verification controls */}
          {isMpesaAwaiting && (
            <div className="pt-4 border-t border-stone-200 space-y-3">
              <p className="text-sm text-amber-800">This M-Pesa payment is awaiting verification.</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={handleVerifyMpesa}
                  disabled={updating}
                  className="bg-orange-600 hover:bg-orange-700 text-white"
                >
                  Verify M-Pesa Payment
                </Button>
                <Button
                  onClick={handleMarkFailed}
                  disabled={updating}
                  variant="outline"
                  className="border-red-600 text-red-700 hover:bg-red-500/10"
                >
                  Mark Payment Failed
                </Button>
              </div>
            </div>
          )}

          {/* Cash on Delivery controls */}
          {isCod && (order.paymentStatus === 'pending' || order.paymentStatus === 'awaiting_verification' || order.paymentStatus === 'completed' || order.paymentStatus === 'failed') && (
            <div className="pt-4 border-t border-stone-200 space-y-3">
              <p className="text-sm text-stone-600">Cash on Delivery — update when payment is collected or failed.</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={handleCodPaid}
                  disabled={updating}
                  className="bg-orange-600 hover:bg-orange-700 text-white"
                >
                  Mark as Paid on Delivery
                </Button>
                <Button
                  onClick={handleCodNotPaid}
                  disabled={updating}
                  variant="outline"
                  className="border-red-600 text-red-700 hover:bg-red-500/10"
                >
                  Mark as Not Paid
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Verify M-Pesa dialog */}
        {verifyDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" aria-modal="true">
            <div className="bg-white rounded-lg border border-stone-200 p-6 max-w-md w-full shadow-xl">
              <h3 className="text-lg font-semibold text-stone-900 mb-2">Verify M-Pesa Payment</h3>
              <p className="text-stone-600 text-sm mb-4">
                Are you sure you have verified this M-Pesa payment? You can optionally enter the M-Pesa transaction ID below.
              </p>
              <input
                type="text"
                value={mpesaAdminId}
                onChange={(e) => setMpesaAdminId(e.target.value)}
                placeholder="M-Pesa transaction ID (optional)"
                className="admin-input mb-4"
              />
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => { setVerifyDialogOpen(false); setMpesaAdminId('') }} className="border-stone-300 text-stone-700">
                  Cancel
                </Button>
                <Button onClick={handleConfirmVerify} disabled={updating} className="bg-orange-600 hover:bg-orange-700 text-white">
                  {updating ? 'Updating...' : 'Confirm verification'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Customer & items */}
        <div className="bg-white rounded-lg p-6 border border-stone-200 space-y-4">
          <h2 className="text-lg font-semibold text-stone-900">Customer & delivery</h2>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {order.customerName && (
              <div><dt className="text-stone-500">Name</dt><dd className="text-stone-900">{order.customerName}</dd></div>
            )}
            {order.customerEmail && (
              <div><dt className="text-stone-500">Email</dt><dd className="text-stone-900">{order.customerEmail}</dd></div>
            )}
            {order.customerPhone && (
              <div><dt className="text-stone-500">Phone</dt><dd className="text-stone-900">{order.customerPhone}</dd></div>
            )}
            {order.shippingAddress && (
              <div className="md:col-span-2"><dt className="text-stone-500">Shipping address</dt><dd className="text-stone-900">{order.shippingAddress}</dd></div>
            )}
          </dl>
        </div>

        <div className="bg-white rounded-lg p-6 border border-stone-200 space-y-4">
          <h2 className="text-lg font-semibold text-stone-900">Items</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-stone-300 text-stone-600">
                <tr>
                  <th className="text-left py-2 pr-4">Product</th>
                  <th className="text-right py-2 px-2">Qty</th>
                  <th className="text-right py-2 pl-2">Price</th>
                </tr>
              </thead>
              <tbody className="text-stone-700 divide-y divide-stone-200">
                {(order.items ?? []).map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2 pr-4">{item.name ?? item.productName ?? '—'}</td>
                    <td className="text-right py-2 px-2">{item.quantity}</td>
                    <td className="text-right py-2 pl-2">{currency} {(item.price ?? 0).toLocaleString('en-KE')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
