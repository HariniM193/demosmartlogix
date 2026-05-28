import { useState, useEffect } from 'react'
import StatusPill from '../../../components/StatusPill'
import { managerService } from '../../../api/services/managerService'
import { driverService } from '../../../api/services/driverService'
import { pricingService } from '../../../api/services/pricingService'
import { statusVariant, statusReadable, statusDotCls, eventTypeVariant } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

export default function TrackDeliveryTab() {
  const [allOrders,  setAllOrders]  = useState<any[]>([])
  const [listLoading,setListLoading]= useState(true)
  const [search,     setSearch]     = useState('')
  const [selected,   setSelected]   = useState<any>(null)
  const [fulfillment,setFulfillment]= useState<any>(null)
  const [events,     setEvents]     = useState<any[]>([])
  const [pod,        setPod]        = useState<any>(null)
  const [bookings,   setBookings]   = useState<any[]>([])
  const [exceptions, setExceptions] = useState<any[]>([])
  const [loading,    setLoading]    = useState(false)
  const [trackErr,   setTrackErr]   = useState<string | null>(null)

  const CARRIER_OVERRIDES = new Set(['IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CANCELLED'])

  const deriveStatus = (fStatus: string | undefined, bkgs: any[], fetchedPod: any, evts: any[]) => {
    const overrideBkg = bkgs.find(b => CARRIER_OVERRIDES.has((b.status ?? '').toUpperCase()))
    if (overrideBkg) return (overrideBkg.status ?? 'PENDING').toUpperCase()
    if (fetchedPod) return 'DELIVERED'
    if (evts.some(ev => (ev.eventType ?? '').toUpperCase() === 'DELIVERED')) return 'DELIVERED'
    // Use the most-recent significant event so FAILED displays correctly.
    // Handles retries: if OUT_FOR_DELIVERY comes after FAILED → IN_TRANSIT.
    const SIG_EVENTS = ['FAILED', 'RETURNED', 'OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED']
    const latestSig = [...evts]
      .sort((a, b) => new Date(b.timestamp ?? 0).getTime() - new Date(a.timestamp ?? 0).getTime())
      .find(ev => SIG_EVENTS.includes((ev.eventType ?? '').toUpperCase()))
    if (latestSig) {
      const et = (latestSig.eventType ?? '').toUpperCase()
      if (['FAILED', 'RETURNED'].includes(et))                        return 'FAILED'
      if (['OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED'].includes(et))  return 'IN_TRANSIT'
    }
    return (fStatus ?? 'PENDING').toUpperCase()
  }

  useEffect(() => {
    // Mirrors the three-step deriveStatus() used by loadDetail:
    //   1. carrier booking status (CARRIER_OVERRIDES)
    //   2. event history containing 'DELIVER'  ← proven to work for CUSTOMER role
    // getMyOrders() is used instead of getAllFulfillments() (CUSTOMER has no access to the latter).
    ;(async () => {
      try {
        const fRes = await managerService.getMyOrders()
        const orders: any[] = fRes.data ?? []

        // Fetch carrier bookings + event history per order, all in parallel
        const [bkgResults, evtResults] = await Promise.all([
          Promise.all(orders.map(o =>
            pricingService.getBookingsByFulfillment(o.fulfillmentId)
              .catch(() => ({ data: [] }))
          )),
          Promise.all(orders.map(o =>
            driverService.getEventHistory(o.fulfillmentId)
              .catch(() => ({ data: [] }))
          )),
        ])

        setAllOrders(orders.map((o, i) => {
          const bkgs: any[] = Array.isArray(bkgResults[i].data) ? bkgResults[i].data : []
          const evts: any[] = Array.isArray(evtResults[i].data) ? evtResults[i].data : []

          // Step 1 — carrier booking override
          const rankBkg = (s: string) =>
            s === 'COMPLETED' ? 4 : s === 'DELIVERED' ? 3 : s === 'IN_TRANSIT' ? 2 :
            CARRIER_OVERRIDES.has(s) ? 1 : 0
          const best = bkgs
            .filter(b => CARRIER_OVERRIDES.has((b.status ?? '').toUpperCase()))
            .sort((a, b) => rankBkg((b.status ?? '').toUpperCase()) - rankBkg((a.status ?? '').toUpperCase()))[0]
          if (best) return { ...o, status: (best.status ?? '').toUpperCase() }

          // Step 2 — event history (same fallback as deriveStatus in the detail view)
          if (evts.some(ev => (ev.eventType ?? '').toUpperCase() === 'DELIVERED')) {
            return { ...o, status: 'DELIVERED' }
          }
          // Step 3: most-recent significant event — detects FAILED / retry correctly
          const SIG_EVENTS = ['FAILED', 'RETURNED', 'OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED']
          const latestSig = [...evts]
            .sort((a, b) => new Date(b.timestamp ?? 0).getTime() - new Date(a.timestamp ?? 0).getTime())
            .find(ev => SIG_EVENTS.includes((ev.eventType ?? '').toUpperCase()))
          if (latestSig) {
            const et = (latestSig.eventType ?? '').toUpperCase()
            if (['FAILED', 'RETURNED'].includes(et))                        return { ...o, status: 'FAILED' }
            if (['OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED'].includes(et))  return { ...o, status: 'IN_TRANSIT' }
          }

          return o
        }))
      } catch {
        setAllOrders([])
      } finally {
        setListLoading(false)
      }
    })()
  }, [])

  const loadDetail = async (order: any) => {
    if (!order?.fulfillmentId) return
    setSelected(order); setLoading(true); setTrackErr(null)
    setFulfillment(null); setEvents([]); setPod(null); setBookings([]); setExceptions([])
    try {
      const [fRes, evRes] = await Promise.all([
        managerService.getFulfillment(order.fulfillmentId),
        driverService.getEventHistory(order.fulfillmentId),
      ])
      setFulfillment(fRes.data)
      setEvents(evRes.data ?? [])

      let fetchedPod: any = null
      try { fetchedPod = (await driverService.getPodByFulfillment(order.fulfillmentId)).data; setPod(fetchedPod) }
      catch { setPod(null) }

      let fetchedBkgs: any[] = []
      try {
        const cb = await pricingService.getBookingsByFulfillment(order.fulfillmentId)
        fetchedBkgs = Array.isArray(cb.data) ? cb.data : []
        setBookings(fetchedBkgs)
      } catch { setBookings([]) }

      try {
        const exRes = await driverService.getExceptionsByFulfillment(order.fulfillmentId)
        setExceptions(Array.isArray(exRes.data) ? exRes.data : [])
      } catch { setExceptions([]) }

      const effectiveStatus = deriveStatus(fRes.data?.status, fetchedBkgs, fetchedPod, evRes.data ?? [])
      setAllOrders(prev => prev.map(o => o.fulfillmentId === order.fulfillmentId ? { ...o, status: effectiveStatus } : o))
    } catch (ex: unknown) {
      setTrackErr(getErrorMessage(ex))
    } finally { setLoading(false) }
  }

  const q = search.trim().toLowerCase()
  const filtered = q
    ? allOrders.filter(o =>
        (o.fulfillmentId ?? '').toLowerCase().includes(q) ||
        (o.orderId       ?? '').toLowerCase().includes(q) ||
        (o.status        ?? '').toLowerCase().includes(q) ||
        (o.deliveryAddress ?? '').toLowerCase().includes(q))
    : allOrders

  return (
    <div className="space-y-6">
      {/* Order list */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">My Orders</h2>
            <p className="text-slate-400 text-xs mt-0.5">
              {listLoading ? 'Loading…' : `${allOrders.length} order${allOrders.length !== 1 ? 's' : ''} · click a row to track`}
            </p>
          </div>
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none"
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by ID, status…"
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-pink-400 w-52" />
          </div>
        </div>

        {listLoading ? (
          <div className="flex justify-center py-10">
            <div className="w-5 h-5 border-2 border-slate-300 border-t-pink-500 rounded-full animate-spin" />
          </div>
        ) : allOrders.length === 0 ? (
          <div className="flex flex-col items-center py-12 gap-3 text-center px-6">
            <svg className="w-12 h-12 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
            </svg>
            <p className="text-slate-500 text-sm font-medium">No orders yet</p>
            <p className="text-slate-400 text-xs">Place your first order using the "Place Order" tab.</p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Order Ref', 'Product', 'Status', 'Delivery Address', 'Placed On'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(o => {
                  const isActive = selected?.fulfillmentId === o.fulfillmentId
                  const dot = statusDotCls[(o.status ?? '').toUpperCase()] ?? 'bg-slate-400'
                  return (
                    <tr key={o.fulfillmentId} onClick={() => loadDetail(o)}
                      className={`cursor-pointer transition-colors ${isActive ? 'bg-pink-50' : 'hover:bg-slate-50'}`}>
                      <td className="px-4 py-3 font-mono font-bold text-pink-700 whitespace-nowrap">
                        {isActive && <span className="inline-block w-1.5 h-1.5 rounded-full bg-pink-500 mr-1.5 mb-0.5" />}
                        {o.fulfillmentId}
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-[140px] truncate" title={o.productName ?? ''}>
                        {o.productName ?? <span className="text-slate-300 italic">—</span>}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
                          <span className="text-slate-700 font-medium">{statusReadable(o.status)}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 max-w-[180px] truncate">{o.deliveryAddress ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                        {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  )
                })}
                {filtered.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">No orders match "{search}"</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Tracking detail */}
      {(loading || trackErr || fulfillment) && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          {loading && (
            <div className="flex items-center gap-2 text-slate-500 text-sm">
              <div className="w-4 h-4 border-2 border-slate-300 border-t-pink-500 rounded-full animate-spin" />
              Loading tracking information…
            </div>
          )}
          {trackErr && <ErrorBanner message={trackErr} onDismiss={() => setTrackErr(null)} variant="error" />}
          {fulfillment && (() => {
            const effectiveStatus = deriveStatus(fulfillment.status, bookings, pod, events)
            return (
              <div className="space-y-5">
                {/* Status header */}
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    effectiveStatus === 'DELIVERED' || effectiveStatus === 'COMPLETED'
                      ? 'bg-emerald-100'
                      : effectiveStatus === 'FAILED' || effectiveStatus === 'CANCELLED'
                      ? 'bg-red-100'
                      : 'bg-blue-100'
                  }`}>
                    {effectiveStatus === 'DELIVERED' || effectiveStatus === 'COMPLETED' ? (
                      <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    ) : effectiveStatus === 'IN_TRANSIT' || effectiveStatus === 'ENROUTE' ? (
                      <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
                      </svg>
                    ) : (
                      <svg className="w-6 h-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    )}
                  </div>
                  <div>
                    <p className="text-slate-800 font-bold text-base">{statusReadable(effectiveStatus)}</p>
                    <p className="text-slate-400 text-xs mt-0.5 font-mono">{fulfillment.fulfillmentId}</p>
                  </div>
                  <div className="ml-auto">
                    <StatusPill status={statusVariant(effectiveStatus)} label={effectiveStatus} />
                  </div>
                </div>

                {/* Details grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-100">
                  {fulfillment.productName && (
                    <div className="col-span-2 sm:col-span-4">
                      <p className="text-slate-400 text-xs">Product / Item</p>
                      <p className="text-slate-800 text-sm font-semibold mt-0.5">{fulfillment.productName}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-slate-400 text-xs">Delivery Address</p>
                    <p className="text-slate-700 text-sm font-medium mt-0.5 leading-snug">{fulfillment.deliveryAddress ?? '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">Service Level</p>
                    <p className="text-slate-700 text-sm font-medium mt-0.5">{fulfillment.serviceLevel ?? '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">Order Placed</p>
                    <p className="text-slate-700 text-sm font-medium mt-0.5">
                      {fulfillment.createdAt ? new Date(fulfillment.createdAt).toLocaleDateString() : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">Delivery Window</p>
                    <p className="text-slate-700 text-sm font-medium mt-0.5">
                      {fulfillment.deliveryWindowStart
                        ? new Date(fulfillment.deliveryWindowStart).toLocaleDateString()
                        : '—'}
                    </p>
                  </div>
                </div>

                {/* POD confirmation */}
                {pod && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-emerald-800 font-semibold text-sm">Delivery Confirmed</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                      <div><span className="text-slate-400">Delivered at: </span>
                        {pod.deliveredAt ? new Date(pod.deliveredAt).toLocaleString() : '—'}</div>
                      <div><span className="text-slate-400">Quantity: </span>{pod.quantityDelivered ?? '—'}</div>
                      {pod.notes && <div className="col-span-2"><span className="text-slate-400">Notes: </span>{pod.notes}</div>}
                    </div>
                  </div>
                )}

                {/* Carrier booking section — only shown when actual 3PL bookings exist */}
                {(() => {
                  if (bookings.length === 0) return null

                  return (
                    <div className="rounded-xl bg-purple-50 border border-purple-200 p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <svg className="w-4 h-4 text-purple-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
                        </svg>
                        <p className="text-purple-800 font-semibold text-sm">Third-Party Carrier Delivery</p>
                      </div>

                      {bookings.length > 0 ? (
                        <div className="space-y-3">
                          {bookings.map((b: any) => {
                            const bStatus = (b.status ?? '').toUpperCase()
                            const statusCls =
                              bStatus === 'DELIVERED' || bStatus === 'COMPLETED'
                                ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                : bStatus === 'IN_TRANSIT'
                                ? 'bg-sky-100 text-sky-700 border border-sky-200'
                                : bStatus === 'CANCELLED'
                                ? 'bg-red-100 text-red-700 border border-red-200'
                                : bStatus === 'CONFIRMED'
                                ? 'bg-blue-100 text-blue-700 border border-blue-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            return (
                              <div key={b.carrierBookingId} className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                <div>
                                  <p className="text-slate-400 mb-0.5">Carrier ID</p>
                                  <p className="text-slate-700 font-mono font-semibold">{b.carrierId ?? '—'}</p>
                                </div>
                                <div>
                                  <p className="text-slate-400 mb-0.5">Booking Status</p>
                                  <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${statusCls}`}>
                                    {b.status ?? '—'}
                                  </span>
                                </div>
                                {b.externalRef && (
                                  <div>
                                    <p className="text-slate-400 mb-0.5">AWB / Ref</p>
                                    <p className="text-slate-700 font-mono">{b.externalRef}</p>
                                  </div>
                                )}
                                <div>
                                  <p className="text-slate-400 mb-0.5">Carrier Fee</p>
                                  <p className="text-slate-700 font-medium">
                                    {b.currency && b.feeAmount != null ? `${b.currency} ${b.feeAmount}` : '—'}
                                  </p>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        <div className="flex items-start gap-2 text-xs text-purple-700">
                          <svg className="w-3.5 h-3.5 mt-0.5 shrink-0 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                          </svg>
                          <p>
                            This order is being fulfilled by an outsourced third-party carrier.
                            Live tracking details are managed by the carrier and will be reflected in the status above.
                          </p>
                        </div>
                      )}
                    </div>
                  )
                })()}

                {/* Delivery issues / exceptions */}
                {exceptions.length > 0 && (() => {
                  const latest = exceptions[0]
                  const isReturnToHub = (latest.suggestedAction ?? '').toUpperCase() === 'RETURN_TO_HUB'
                  const isEscalated   = (latest.status ?? '').toUpperCase() === 'ESCALATED'
                  return (
                    <div className={`rounded-xl p-4 border ${isReturnToHub ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
                      <div className="flex items-start gap-3">
                        <svg className={`w-5 h-5 shrink-0 mt-0.5 ${isReturnToHub ? 'text-red-500' : 'text-amber-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                        </svg>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-semibold ${isReturnToHub ? 'text-red-800' : 'text-amber-800'}`}>
                            {isReturnToHub
                              ? 'Order Being Returned to Hub'
                              : isEscalated
                              ? 'Delivery Issue — Escalated'
                              : 'Delivery Attempt Unsuccessful'}
                          </p>
                          <p className={`text-xs mt-1 ${isReturnToHub ? 'text-red-600' : 'text-amber-700'}`}>
                            {isReturnToHub
                              ? `Our driver was unable to deliver your order after ${exceptions.length} attempt${exceptions.length !== 1 ? 's' : ''}. It is being returned to our hub. Our support team will contact you to reschedule.`
                              : `Our driver encountered an issue delivering your order (${exceptions.length} attempt${exceptions.length !== 1 ? 's' : ''}). We are working on it and will retry delivery soon.`}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-3 text-xs">
                            <span className={`font-medium ${isReturnToHub ? 'text-red-700' : 'text-amber-700'}`}>
                              Reason: {latest.reasonCode?.replace(/_/g, ' ') ?? '—'}
                            </span>
                            <span className={`${isReturnToHub ? 'text-red-500' : 'text-amber-500'}`}>
                              Attempts: {exceptions.length}
                            </span>
                            <span className={`${isReturnToHub ? 'text-red-500' : 'text-amber-500'}`}>
                              Last reported: {latest.raisedAt ? new Date(latest.raisedAt).toLocaleString() : '—'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })()}

                {/* Event timeline */}
                <div>
                  <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-3">Delivery Timeline</p>
                  {events.length === 0 ? (
                    <div className="flex items-center gap-3 py-6 justify-center text-center">
                      <svg className="w-8 h-8 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <div>
                        <p className="text-slate-500 text-sm font-medium">No updates yet</p>
                        <p className="text-slate-400 text-xs">We'll update this timeline as your order progresses.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="relative">
                      {events.map((ev, idx) => {
                        const v = eventTypeVariant(ev.eventType)
                        const dot  = v === 'success' ? 'bg-emerald-500' : v === 'error' ? 'bg-red-500' : v === 'info' ? 'bg-blue-500' : 'bg-slate-400'
                        const line = v === 'success' ? 'bg-emerald-200' : v === 'error' ? 'bg-red-200' : v === 'info' ? 'bg-blue-200' : 'bg-slate-200'
                        return (
                          <div key={ev.eventId ?? idx} className="flex gap-3">
                            <div className="flex flex-col items-center w-6 shrink-0">
                              <div className={`w-2.5 h-2.5 rounded-full ${dot} mt-1 shrink-0`} />
                              {idx < events.length - 1 && <div className={`w-0.5 flex-1 my-1 ${line}`} />}
                            </div>
                            <div className="flex-1 min-w-0 pb-4">
                              <div className="flex items-center gap-2 flex-wrap">
                                <StatusPill status={v} label={ev.eventType ?? '—'} />
                                <span className="text-slate-400 text-xs">
                                  {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : '—'}
                                </span>
                              </div>
                              {ev.location?.address && (
                                <p className="text-slate-400 text-xs mt-1">📍 {ev.location.address}</p>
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
      )}

      {!selected && !loading && (
        <div className="bg-white rounded-xl border border-dashed border-slate-200 p-8 text-center">
          <svg className="w-10 h-10 text-slate-200 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
          </svg>
          <p className="text-slate-500 text-sm font-medium">Select an order above to see its tracking timeline</p>
        </div>
      )}
    </div>
  )
}
