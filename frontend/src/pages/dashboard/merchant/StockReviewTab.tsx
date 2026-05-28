import { useState, useEffect, useCallback } from 'react'
import { managerService } from '../../../api/services/managerService'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmt(dt: string | null | undefined) {
  if (!dt) return '—'
  try { return new Date(dt).toLocaleDateString() } catch { return '—' }
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function StockReviewTab() {
  const [orders,   setOrders]   = useState<any[]>([])
  const [loading,  setLoading]  = useState(true)
  const [acting,   setActing]   = useState<string | null>(null)  // fulfillmentId being acted on
  const [err,      setErr]      = useState('')

  const load = useCallback(async () => {
    setLoading(true); setErr('')
    try {
      const res = await managerService.getMerchantQueue()
      setOrders(res.data ?? [])
    } catch (e: unknown) {
      setErr(getErrorMessage(e))
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const decide = async (id: string, decision: 'APPROVE' | 'REJECT') => {
    setActing(id); setErr('')
    try {
      await managerService.merchantDecision(id, decision)
      await load()
    } catch (e: unknown) {
      setErr(getErrorMessage(e))
      setActing(null)
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="inline-block w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-slate-400 text-sm">Loading pending orders…</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-slate-800 font-semibold text-sm">Stock Review Queue</h3>
          <p className="text-slate-400 text-xs mt-0.5">
            {orders.length} order{orders.length !== 1 ? 's' : ''} awaiting your stock confirmation
          </p>
        </div>
        <button onClick={load}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 text-xs hover:bg-slate-50 transition">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 px-4 py-3 rounded-lg bg-orange-50 border border-orange-200">
        <svg className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
        </svg>
        <p className="text-orange-700 text-xs">
          <span className="font-semibold">Stock Check Required — </span>
          Review each customer order below. Click <strong>Proceed</strong> if you have stock to fulfil it, or
          <strong> Return</strong> to reject the order back to the customer.
        </p>
      </div>

      <ErrorBanner message={err} onDismiss={() => setErr('')} />

      {/* Empty state */}
      {orders.length === 0 && !err ? (
        <div className="bg-white rounded-xl border border-slate-200 py-16 text-center px-6">
          <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-slate-600 text-sm font-medium">No pending orders</p>
          <p className="text-slate-400 text-xs mt-1 max-w-xs mx-auto">
            No orders are awaiting your confirmation right now.
            <br />
            <span className="text-amber-600 font-medium">
              If you expected to see orders, ask an admin to set your login username on your merchant profile (Manage Merchants tab).
            </span>
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Customer', 'Order ID', 'Fulfilment Ref', 'Service', 'Weight', 'Delivery Address', 'Placed', 'Decision'].map(h => (
                    <th key={h} className="px-4 py-3 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map(o => {
                  const fid      = o.fulfillmentId ?? o.id
                  const isActing = acting === fid
                  return (
                    <tr key={fid} className={`transition-colors ${isActing ? 'bg-slate-50 opacity-60' : 'hover:bg-slate-50'}`}>
                      <td className="px-4 py-3 text-slate-700 font-medium">{o.customerId ?? '—'}</td>
                      <td className="px-4 py-3 font-mono text-slate-600">{o.orderId ?? '—'}</td>
                      <td className="px-4 py-3 font-mono font-bold text-teal-700">{fid}</td>
                      <td className="px-4 py-3 text-slate-600">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                          {o.serviceLevel ?? '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {o.packageWeightKg != null ? `${o.packageWeightKg} kg` : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-500 max-w-[200px]">
                        <p className="truncate">{o.deliveryAddress ?? o.deliveryPostalCode ?? '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{fmt(o.createdAt)}</td>
                      <td className="px-4 py-3">
                        {isActing ? (
                          <div className="flex items-center gap-1.5 text-slate-400">
                            <span className="w-3.5 h-3.5 border-2 border-slate-300 border-t-slate-500 rounded-full animate-spin shrink-0" />
                            <span>Processing…</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => decide(fid, 'APPROVE')}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition">
                              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                              </svg>
                              Proceed
                            </button>
                            <button
                              onClick={() => decide(fid, 'REJECT')}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 text-xs font-medium transition">
                              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                              </svg>
                              Return
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
