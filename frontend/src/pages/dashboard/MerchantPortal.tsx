import { useState, useEffect, useCallback } from 'react'
import LoadingSpinner from '../../components/LoadingSpinner'
import ApiError from '../../components/ApiError'
import { managerService } from '../../api/services/managerService'
import { pricingService } from '../../api/services/pricingService'
import { driverService } from '../../api/services/driverService'
import { useAuth } from '../../context/AuthContext'
import { MerchantTab, CARRIER_OVERRIDES } from './merchant/shared'
import OverviewTab from './merchant/OverviewTab'
import SubmitOrderTab from './merchant/SubmitOrderTab'
import StockReviewTab from './merchant/StockReviewTab'
import TrackTab from './merchant/TrackTab'
import SettlementsTab from './merchant/SettlementsTab'
import ManageMerchantsTab from './merchant/ManageMerchantsTab'

// ── Main Component ────────────────────────────────────────────────────────────
export default function MerchantPortal() {
  const { user } = useAuth()
  const role      = user?.role?.toUpperCase() ?? ''
  const canManage = ['ADMIN', 'SUPER_ADMIN', 'LOGISTICS_MANAGER'].includes(role)
  const isMerchant = role === 'MERCHANT'

  const [activeTab,       setActiveTab]       = useState<MerchantTab>('overview')
  const [fulfillments,    setFulfillments]    = useState<any[]>([])
  const [allBookings,     setAllBookings]     = useState<any[]>([])
  const [activeMerchants, setActiveMerchants] = useState<any[]>([])
  const [loading,         setLoading]         = useState(true)
  const [error,           setError]           = useState<any>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const [fRes, bRes, mRes] = await Promise.allSettled([
        managerService.getAllFulfillments(),
        pricingService.getAllBookings(),
        managerService.getActiveMerchants(),
      ])
      const rawFulfillments: any[] = fRes.status === 'fulfilled' ? (fRes.value.data ?? []) : []
      const rawBookings:     any[] = bRes.status === 'fulfilled' ? (Array.isArray(bRes.value.data) ? bRes.value.data : []) : []

      // Pass 1: booking-status merge (works when booking carries fulfillmentId)
      const bookingStatusMap: Record<string, string> = {}
      for (const b of rawBookings) {
        const fid = b.fulfillmentId
        const bs  = (b.status ?? '').toUpperCase()
        if (!CARRIER_OVERRIDES.has(bs)) continue
        const rank = (s: string) => s === 'COMPLETED' ? 4 : s === 'DELIVERED' ? 3 : s === 'IN_TRANSIT' ? 2 : 1
        const prev = bookingStatusMap[fid]
        if (!prev || rank(bs) > rank(prev)) bookingStatusMap[fid] = bs
      }
      let merged = rawFulfillments.map(f => {
        const override = bookingStatusMap[f.fulfillmentId]
        return override ? { ...f, status: override } : f
      })

      // Pass 2: for orders still at low-rank status, check event history.
      // A DELIVERED event means the driver confirmed delivery even if the
      // carrier booking status was never updated — mirrors deriveEffectiveStatus().
      const EVT_CHECK = new Set(['PENDING', 'BOOKED', 'CONFIRMED', 'IN_TRANSIT'])
      const evtCandidates = merged.filter(f => EVT_CHECK.has((f.status ?? '').toUpperCase()))
      if (evtCandidates.length > 0) {
        const evtResults = await Promise.all(
          evtCandidates.map(f =>
            driverService.getEventHistory(f.fulfillmentId).catch(() => ({ data: [] }))
          )
        )
        const deliveredIds  = new Set<string>()
        const failedIds     = new Set<string>()
        const inTransitIds  = new Set<string>()
        const SIG_EVENTS    = ['FAILED', 'RETURNED', 'OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED']
        evtCandidates.forEach((f, idx) => {
          const evts: any[] = Array.isArray(evtResults[idx].data) ? evtResults[idx].data : []
          const fid = f.fulfillmentId
          if (evts.some(ev => (ev.eventType ?? '').toUpperCase() === 'DELIVERED')) {
            deliveredIds.add(fid)
          } else {
            // Use most-recent significant event so FAILED shows correctly.
            // Handles retries: OUT_FOR_DELIVERY after FAILED → IN_TRANSIT, not FAILED.
            const latestSig = [...evts]
              .sort((a, b) => new Date(b.timestamp ?? 0).getTime() - new Date(a.timestamp ?? 0).getTime())
              .find(ev => SIG_EVENTS.includes((ev.eventType ?? '').toUpperCase()))
            if (latestSig) {
              const et = (latestSig.eventType ?? '').toUpperCase()
              if (['FAILED', 'RETURNED'].includes(et))                         failedIds.add(fid)
              else if (['OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED'].includes(et)) inTransitIds.add(fid)
            }
          }
        })
        merged = merged.map(f => {
          if (deliveredIds.has(f.fulfillmentId))  return { ...f, status: 'DELIVERED' }
          if (failedIds.has(f.fulfillmentId))     return { ...f, status: 'FAILED' }
          if (inTransitIds.has(f.fulfillmentId))  return { ...f, status: 'IN_TRANSIT' }
          return f
        })
      }

      setFulfillments(merged)
      setAllBookings(rawBookings)
      setActiveMerchants(mRes.status === 'fulfilled' ? (mRes.value.data ?? []) : [])
    } catch (e) {
      setError(e)
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  if (loading) return <LoadingSpinner message="Loading merchant portal…" />
  if (error)   return <ApiError message={error?.response?.data?.message || error?.message} status={error?.response?.status} onRetry={load} />

  const tabs: { id: MerchantTab; label: string; icon: string }[] = [
    {
      id: 'overview', label: 'Overview',
      icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    },
    ...(!isMerchant ? [{
      id: 'submit' as MerchantTab, label: 'Submit Order',
      icon: 'M12 4v16m8-8H4',
    }] : []),
    ...(isMerchant ? [{
      id: 'stock-review' as MerchantTab, label: 'Stock Review',
      icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
    }] : []),
    {
      id: 'track', label: 'Track Shipments',
      icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7',
    },
    ...(!isMerchant ? [{
      id: 'settlements' as MerchantTab, label: 'Settlements',
      icon: 'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
    }] : []),
    ...(canManage ? [{
      id: 'manage' as MerchantTab, label: 'Manage Merchants',
      icon: 'M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z',
    }] : []),
  ]

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-slate-800 font-bold text-xl">Merchant Portal</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {fulfillments.length} fulfilment{fulfillments.length !== 1 ? 's' : ''} · {allBookings.length} carrier booking{allBookings.length !== 1 ? 's' : ''}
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

      {/* Tab navigation */}
      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 flex-wrap">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition flex-1 justify-center min-w-[120px] ${
              activeTab === tab.id
                ? 'bg-white text-teal-700 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-700 hover:bg-white/60'
            }`}>
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d={tab.icon} />
            </svg>
            <span className="whitespace-nowrap">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div>
        {activeTab === 'overview'      && <OverviewTab fulfillments={fulfillments} bookings={allBookings} onTabChange={setActiveTab} />}
        {activeTab === 'submit'        && !isMerchant && <SubmitOrderTab activeMerchants={activeMerchants} />}
        {activeTab === 'stock-review'  && isMerchant && <StockReviewTab />}
        {activeTab === 'track'         && <TrackTab allFulfillments={fulfillments} allBookings={allBookings} loading={false} />}
        {activeTab === 'settlements'   && !isMerchant && <SettlementsTab fulfillments={fulfillments} bookings={allBookings} />}
        {activeTab === 'manage'        && canManage && <ManageMerchantsTab />}
      </div>
    </div>
  )
}
