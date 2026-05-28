import { useState, useEffect, useCallback } from 'react'
import StatusPill from '../../../components/StatusPill'
import { pricingService } from '../../../api/services/pricingService'
import { inp, lbl } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

export default function ReturnsTab({ orders }: { orders: any[] }) {
  const [allReturns,   setAllReturns]   = useState<any[]>([])
  const [loadingRet,   setLoadingRet]   = useState(true)
  const [showModal,    setShowModal]    = useState(false)
  const [modalOrder,   setModalOrder]   = useState<any>(null)
  const [pickupStart,  setPickupStart]  = useState('')
  const [pickupEnd,    setPickupEnd]    = useState('')
  const [customerNote, setCustomerNote] = useState('')
  const [submitting,   setSubmitting]   = useState(false)
  const [submitErr,    setSubmitErr]    = useState('')
  const [submitOk,     setSubmitOk]     = useState(false)

  const loadAll = useCallback(async () => {
    setLoadingRet(true)
    try {
      // Fetch returns scoped to the customer's own orders (parallel calls per fulfillment)
      const returnArrays = await Promise.all(
        orders.map((o: any) =>
          pricingService.getReturnsByFulfillment(o.fulfillmentId)
            .then(r => Array.isArray(r.data) ? r.data : [])
            .catch(() => [])
        )
      )
      setAllReturns(returnArrays.flat())
    } catch {
      setAllReturns([])
    } finally {
      setLoadingRet(false)
    }
  }, [orders])

  useEffect(() => { loadAll() }, [loadAll])

  // Use the enriched status from CustomerDashboard (merges carrier + driver event statuses)
  const deliveredOrders = orders.filter(o =>
    ['DELIVERED', 'COMPLETED'].includes((o.status ?? '').toUpperCase())
  )

  const existingReturnIds = new Set(allReturns.map((r: any) => r.fulfillmentId))

  const openReturnModal = (order: any) => {
    setModalOrder(order)
    setPickupStart(''); setPickupEnd(''); setCustomerNote('')
    setSubmitErr(''); setSubmitOk(false)
    setShowModal(true)
  }

  const submitReturn = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!modalOrder) return
    setSubmitting(true); setSubmitErr('')
    try {
      await pricingService.createReturn({
        fulfillmentId:     modalOrder.fulfillmentId,
        pickupWindowStart: pickupStart    || null,
        pickupWindowEnd:   pickupEnd      || null,
        customerNote:      customerNote.trim() || null,
      })
      setSubmitOk(true)
      loadAll()
      setTimeout(() => setShowModal(false), 2000)
    } catch (ex: unknown) {
      setSubmitErr(getErrorMessage(ex))
    } finally { setSubmitting(false) }
  }

  const returnStatusVariant = (s: string) => {
    const u = (s ?? '').toUpperCase()
    if (['REFUNDED', 'RESTOCKED', 'COMPLETED'].includes(u)) return 'success'
    if (['REJECTED', 'SCRAPPED'].includes(u))               return 'error'
    if (['INSPECTED'].includes(u))                          return 'info'
    return 'pending'
  }

  return (
    <div className="space-y-6">
      {/* Return request modal */}
      {showModal && modalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-gradient-to-r from-orange-500 to-rose-600 px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-white font-semibold text-sm">Request a Return</h3>
                <p className="text-white/70 text-xs mt-0.5">{modalOrder.fulfillmentId}</p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white transition">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={submitReturn} className="p-6 space-y-4">
              {submitOk ? (
                <div className="flex flex-col items-center py-4 gap-3 text-center">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                    <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="text-slate-700 font-semibold">Return requested successfully!</p>
                  <p className="text-slate-400 text-xs">Our team will schedule a pickup within your preferred window.</p>
                </div>
              ) : (
                <>
                  <ErrorBanner message={submitErr} onDismiss={() => setSubmitErr('')} />
                  <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
                    <p className="text-amber-700 text-xs">
                      You're requesting a return for order <span className="font-mono font-semibold">{modalOrder.fulfillmentId}</span>.
                      Please select your preferred pickup window.
                    </p>
                  </div>
                  <div>
                    <label className={lbl}>Pickup Window Start</label>
                    <input type="datetime-local" value={pickupStart}
                      onChange={e => setPickupStart(e.target.value)} className={inp} />
                  </div>
                  <div>
                    <label className={lbl}>Pickup Window End</label>
                    <input type="datetime-local" value={pickupEnd}
                      onChange={e => setPickupEnd(e.target.value)} className={inp} />
                  </div>
                  <div>
                    <label className={lbl}>Reason / Note <span className="text-slate-400 font-normal">(optional)</span></label>
                    <textarea value={customerNote} onChange={e => setCustomerNote(e.target.value)}
                      rows={3} placeholder="Describe the issue — e.g. damaged packaging, wrong item…"
                      className={inp} />
                  </div>
                  <div className="flex gap-3 pt-1">
                    <button type="button" onClick={() => setShowModal(false)}
                      className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
                      Cancel
                    </button>
                    <button type="submit" disabled={submitting}
                      className="flex-1 py-2.5 rounded-lg bg-gradient-to-r from-orange-500 to-rose-600 text-white text-sm font-semibold disabled:opacity-60 transition">
                      {submitting ? 'Submitting…' : 'Submit Return'}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Eligible for return */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-slate-800 font-semibold text-sm">Eligible for Return</h2>
          <p className="text-slate-400 text-xs mt-0.5">Delivered orders that can be returned</p>
        </div>
        {deliveredOrders.length === 0 ? (
          <div className="flex flex-col items-center py-10 gap-2 text-center px-6">
            <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 9.75h4.875a2.625 2.625 0 010 5.25H12M8.25 9.75L10.5 7.5m-2.25 2.25L10.5 12m9.75-3.75c0 6.75-9 12.375-9 12.375S1.5 15 1.5 8.25a9 9 0 1118 0z" />
            </svg>
            <p className="text-slate-500 text-sm font-medium">No delivered orders</p>
            <p className="text-slate-400 text-xs">Delivered orders will appear here when eligible for return.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {deliveredOrders.map(o => {
              const alreadyReturned = existingReturnIds.has(o.fulfillmentId)
              return (
                <div key={o.fulfillmentId} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-sm font-bold text-slate-800">{o.fulfillmentId}</p>
                    <p className="text-slate-400 text-xs mt-0.5 truncate">{o.deliveryAddress ?? 'No address on file'}</p>
                    <p className="text-slate-400 text-xs mt-0.5">
                      {o.createdAt ? `Placed ${new Date(o.createdAt).toLocaleDateString()}` : ''}
                    </p>
                  </div>
                  {alreadyReturned ? (
                    <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-500 text-xs font-medium shrink-0">
                      Return requested
                    </span>
                  ) : (
                    <button onClick={() => openReturnModal(o)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-rose-600 text-white text-xs font-semibold shadow-sm hover:from-orange-600 hover:to-rose-700 transition shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
                      </svg>
                      Request Return
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* My return requests */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-slate-800 font-semibold text-sm">My Return Requests</h2>
          <p className="text-slate-400 text-xs mt-0.5">
            {loadingRet ? 'Loading…' : `${allReturns.length} return${allReturns.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        {loadingRet ? (
          <div className="flex justify-center py-10">
            <div className="w-5 h-5 border-2 border-slate-300 border-t-orange-500 rounded-full animate-spin" />
          </div>
        ) : allReturns.length === 0 ? (
          <div className="flex flex-col items-center py-10 gap-2 text-center px-6">
            <p className="text-slate-500 text-sm font-medium">No return requests</p>
            <p className="text-slate-400 text-xs">Once you request a return, it will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Return ID', 'Order Ref', 'Status', 'Pickup Window', 'Received At'].map(h => (
                    <th key={h} className="px-5 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allReturns.map((r: any) => (
                  <tr key={r.returnId} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 font-mono text-slate-700">{r.returnId}</td>
                    <td className="px-5 py-3 font-mono text-pink-700 font-semibold">{r.fulfillmentId ?? '—'}</td>
                    <td className="px-5 py-3">
                      <StatusPill status={returnStatusVariant(r.status)} label={r.status ?? '—'} />
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {r.pickupWindowStart ? new Date(r.pickupWindowStart).toLocaleString() : '—'}
                      {r.pickupWindowEnd ? ` → ${new Date(r.pickupWindowEnd).toLocaleString()}` : ''}
                    </td>
                    <td className="px-5 py-3 text-slate-400">
                      {r.receivedAt ? new Date(r.receivedAt).toLocaleString() : 'Awaiting pickup'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
