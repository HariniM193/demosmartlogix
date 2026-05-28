import { useState } from 'react'
import StatusPill from '../../../components/StatusPill'
import { managerService } from '../../../api/services/managerService'
import { driverService } from '../../../api/services/driverService'
import { pricingService } from '../../../api/services/pricingService'
import { statusDotCls, statusVariant, deriveEffectiveStatus, eventTypeVariant } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

export default function TrackTab({ allFulfillments, allBookings }: {
  allFulfillments: any[]; allBookings: any[]; loading: boolean
}) {
  const [search,          setSearch]          = useState('')
  const [selected,        setSelected]        = useState<any>(null)
  const [fulfillment,     setFulfillment]     = useState<any>(null)
  const [events,          setEvents]          = useState<any[]>([])
  const [pod,             setPod]             = useState<any>(null)
  const [carrierBookings, setCarrierBookings] = useState<any[]>([])
  const [exceptions,      setExceptions]      = useState<any[]>([])
  const [detailLoading,   setDetailLoading]   = useState(false)
  const [detailError,     setDetailError]     = useState<string | null>(null)

  const loadDetail = async (id: string) => {
    setDetailLoading(true); setDetailError(null)
    setFulfillment(null); setEvents([]); setPod(null); setCarrierBookings([]); setExceptions([])
    try {
      const [fRes, evRes] = await Promise.all([
        managerService.getFulfillment(id),
        driverService.getEventHistory(id),
      ])
      setFulfillment(fRes.data)
      setEvents(evRes.data ?? [])
      try { setPod((await driverService.getPodByFulfillment(id)).data) } catch { setPod(null) }
      try {
        const cb = await pricingService.getBookingsByFulfillment(id)
        setCarrierBookings(Array.isArray(cb.data) ? cb.data : [])
      } catch { setCarrierBookings([]) }
      try {
        const exRes = await driverService.getExceptionsByFulfillment(id)
        setExceptions(Array.isArray(exRes.data) ? exRes.data : [])
      } catch { setExceptions([]) }
    } catch (ex: unknown) {
      setDetailError(getErrorMessage(ex))
    } finally { setDetailLoading(false) }
  }

  const selectItem = (f: any) => {
    setSelected(f); setSearch('')
    loadDetail(f.fulfillmentId)
  }

  const q = search.trim().toLowerCase()
  const filtered = q
    ? allFulfillments.filter(f =>
        (f.fulfillmentId ?? '').toLowerCase().includes(q) ||
        (f.orderId       ?? '').toLowerCase().includes(q) ||
        (f.status        ?? '').toLowerCase().includes(q) ||
        (f.deliveryAddress ?? '').toLowerCase().includes(q))
    : allFulfillments

  return (
    <div className="space-y-4">
      {/* Fulfilment list */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">All Shipments</h2>
            <p className="text-slate-400 text-xs mt-0.5">
              {allFulfillments.length} fulfilment{allFulfillments.length !== 1 ? 's' : ''} · click any row to track
            </p>
          </div>
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none"
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Filter by ID, order, status…"
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 w-56" />
          </div>
        </div>

        {allFulfillments.length === 0 ? (
          <div className="px-6 py-10 text-center text-slate-400 text-sm">No fulfillments found.</div>
        ) : (
          <div className="overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Fulfilment ID','Order ID','Product','Status','Address','Created'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(f => {
                  const isSelected = selected?.fulfillmentId === f.fulfillmentId
                  const dot = statusDotCls[(f.status ?? '').toUpperCase()] ?? 'bg-slate-400'
                  return (
                    <tr key={f.fulfillmentId} onClick={() => selectItem(f)}
                      className={`cursor-pointer transition-colors ${isSelected ? 'bg-teal-50' : 'hover:bg-slate-50'}`}>
                      <td className="px-4 py-2.5 font-mono font-bold text-teal-700 whitespace-nowrap">
                        {isSelected && <span className="inline-block w-1.5 h-1.5 rounded-full bg-teal-500 mr-1.5 mb-0.5" />}
                        {f.fulfillmentId}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{f.orderId ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-600 max-w-[140px] truncate" title={f.productName ?? ''}>
                        {f.productName ?? <span className="text-slate-300 italic text-xs">—</span>}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
                          <span className="text-slate-700 font-medium">{f.status ?? '—'}</span>
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 max-w-[200px] truncate" title={f.deliveryAddress ?? ''}>
                        {f.deliveryAddress ?? '—'}
                      </td>
                      <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                        {f.createdAt ? new Date(f.createdAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  )
                })}
                {filtered.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">No results for "{search}"</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail panel */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        {!selected && !detailLoading && (
          <p className="text-slate-400 text-xs text-center py-4">← Select a fulfilment from the list above to see tracking details.</p>
        )}
        {detailLoading && (
          <div className="flex items-center gap-2 text-slate-500 text-sm py-4 justify-center">
            <div className="w-4 h-4 border-2 border-slate-300 border-t-teal-500 rounded-full animate-spin" />
            Loading tracking data…
          </div>
        )}
        {detailError && <ErrorBanner message={detailError} onDismiss={() => setDetailError(null)} variant="error" />}
        {fulfillment && (() => {
          const effectiveStatus = deriveEffectiveStatus(fulfillment.status, carrierBookings, pod, events)
          const hasCarrierBooking = carrierBookings.length > 0
          return (
            <div className="space-y-4">
              {/* Summary strip */}
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Fulfilment Details</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div>
                    <p className="text-slate-400 text-xs">Fulfilment ID</p>
                    <p className="font-mono text-xs font-semibold text-teal-700 break-all">{fulfillment.fulfillmentId}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">Status</p>
                    <StatusPill status={statusVariant(effectiveStatus)} label={effectiveStatus} />
                    {hasCarrierBooking && (
                      <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-semibold">CARRIER BOOKED</span>
                    )}
                  </div>
                  {fulfillment.productName && (
                    <div>
                      <p className="text-slate-400 text-xs">Product</p>
                      <p className="text-slate-700 text-xs font-medium">{fulfillment.productName}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-slate-400 text-xs">Created</p>
                    <p className="text-slate-700 text-xs">{fulfillment.createdAt ? new Date(fulfillment.createdAt).toLocaleString() : '—'}</p>
                  </div>
                  {fulfillment.deliveryAddress && (
                    <div>
                      <p className="text-slate-400 text-xs">Delivery Address</p>
                      <p className="text-slate-700 text-xs truncate" title={fulfillment.deliveryAddress}>{fulfillment.deliveryAddress}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Carrier booking banner */}
              {hasCarrierBooking && (
                <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                  <p className="text-xs font-semibold text-purple-700 uppercase tracking-wide mb-1.5">Outsourced to 3PL Carrier</p>
                  <p className="text-xs text-purple-600 mb-3">This shipment has been handed off to a third-party carrier for delivery.</p>
                  {carrierBookings.map((b: any) => {
                    const bs = (b.status ?? '').toUpperCase()
                    const bsCls = ['COMPLETED','DELIVERED'].includes(bs) ? 'text-emerald-700 font-semibold'
                      : ['IN_TRANSIT','CONFIRMED'].includes(bs) ? 'text-blue-700 font-semibold'
                      : bs === 'CANCELLED' ? 'text-red-600 font-semibold'
                      : 'text-purple-600 font-semibold'
                    return (
                      <div key={b.carrierBookingId} className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-2 last:mb-0">
                        <div><p className="text-slate-400">Carrier ID</p><p className="font-mono font-semibold text-purple-700">{b.carrierId}</p></div>
                        <div><p className="text-slate-400">Booking Status</p><p className={bsCls}>{b.status ?? '—'}</p></div>
                        {b.externalRef && <div><p className="text-slate-400">AWB / Ref</p><p className="font-mono text-slate-700">{b.externalRef}</p></div>}
                        <div><p className="text-slate-400">Carrier Fee</p><p className="text-slate-700">{b.currency ?? ''} {b.feeAmount != null ? Number(b.feeAmount).toFixed(2) : '—'}</p></div>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* POD */}
              {pod ? (
                <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                  <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide mb-2">Proof of Delivery Confirmed</p>
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <div><span className="text-slate-400">Delivered at: </span>{pod.deliveredAt ? new Date(pod.deliveredAt).toLocaleString() : '—'}</div>
                    <div><span className="text-slate-400">POD ID: </span><span className="font-mono">{pod.podId}</span></div>
                    {pod.photoUris?.length > 0 && <div className="col-span-2"><span className="text-slate-400">Photos: </span>{pod.photoUris.join(', ')}</div>}
                  </div>
                </div>
              ) : (
                <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
                  <p className="text-amber-700 text-xs">No Proof of Delivery captured yet.</p>
                </div>
              )}

              {/* Delivery exceptions */}
              {exceptions.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-amber-200 flex items-center gap-2">
                    <svg className="w-4 h-4 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                    </svg>
                    <p className="text-xs font-semibold text-amber-800 uppercase tracking-wide">
                      Delivery Exceptions — {exceptions.length} recorded
                    </p>
                    {exceptions.some(e => (e.suggestedAction ?? '').toUpperCase() === 'RETURN_TO_HUB') && (
                      <span className="ml-auto px-2 py-0.5 rounded-full bg-red-100 border border-red-200 text-red-700 text-[10px] font-bold uppercase tracking-wide">
                        Return to Hub
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-amber-100">
                    {exceptions.map((ex: any, idx: number) => {
                      const isHub = (ex.suggestedAction ?? '').toUpperCase() === 'RETURN_TO_HUB'
                      const statusCls = isHub
                        ? 'bg-red-100 text-red-700 border-red-200'
                        : (ex.status ?? '').toUpperCase() === 'ESCALATED'
                        ? 'bg-orange-100 text-orange-700 border-orange-200'
                        : 'bg-amber-100 text-amber-700 border-amber-200'
                      return (
                        <div key={ex.exceptionId ?? idx} className="px-4 py-3 flex items-start gap-3">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${isHub ? 'bg-red-200 text-red-700' : 'bg-amber-200 text-amber-700'}`}>
                            {idx + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-slate-700 text-xs font-semibold">{ex.reasonCode?.replace(/_/g, ' ') ?? 'Unknown reason'}</span>
                              <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${statusCls}`}>
                                {isHub ? 'RETURN TO HUB' : ex.status ?? '—'}
                              </span>
                            </div>
                            <p className="text-slate-400 text-xs mt-0.5">
                              {ex.raisedAt ? new Date(ex.raisedAt).toLocaleString() : '—'}
                              {ex.suggestedAction && !isHub && <span className="ml-2">· Action: {ex.suggestedAction.replace(/_/g, ' ')}</span>}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Event timeline */}
              <div>
                <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-3">Event History</p>
                {events.length === 0 ? (
                  <div className="flex items-center gap-3 py-8 justify-center text-center">
                    <div>
                      <p className="text-slate-500 text-sm font-medium">No events recorded yet</p>
                      <p className="text-slate-400 text-xs mt-0.5">Events are created when drivers scan or update this shipment.</p>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    {events.map((ev, idx) => {
                      const v    = eventTypeVariant(ev.eventType)
                      const dot  = v === 'success' ? 'bg-emerald-500' : v === 'error' ? 'bg-red-500' : v === 'info' ? 'bg-teal-500' : 'bg-slate-400'
                      const line = v === 'success' ? 'bg-emerald-200' : v === 'error' ? 'bg-red-200'   : v === 'info' ? 'bg-teal-200'  : 'bg-slate-200'
                      return (
                        <div key={ev.eventId ?? idx} className="flex gap-3">
                          <div className="flex flex-col items-center w-6 shrink-0">
                            <div className={`w-2.5 h-2.5 rounded-full ${dot} mt-1 shrink-0`} />
                            {idx < events.length - 1 && <div className={`w-0.5 flex-1 my-1 ${line}`} />}
                          </div>
                          <div className="flex-1 min-w-0 pb-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              <StatusPill status={v} label={ev.eventType ?? '—'} />
                              <span className="text-slate-400 text-xs">{ev.timestamp ? new Date(ev.timestamp).toLocaleString() : '—'}</span>
                            </div>
                            {ev.location && (
                              <p className="text-slate-400 text-xs mt-1">
                                📍 {ev.location.latitude?.toFixed(4)}, {ev.location.longitude?.toFixed(4)}
                                {ev.location.address && ` · ${ev.location.address}`}
                              </p>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )
        })()}
      </div>
    </div>
  )
}
