import { useState, useEffect, useCallback } from 'react'
import LoadingSpinner from '../../components/LoadingSpinner'
import ApiError from '../../components/ApiError'
import { managerService } from '../../api/services/managerService'
import { pricingService } from '../../api/services/pricingService'
import { driverService } from '../../api/services/driverService'
import { useAuth } from '../../context/AuthContext'
import { ManagerTab, mergeBookingStatus } from './logistics/shared'
import OverviewTab from './logistics/OverviewTab'
import FulfillmentsTab from './logistics/FulfillmentsTab'
import OperationsTab from './logistics/OperationsTab'
import FleetTab from './logistics/FleetTab'
import AnalyticsTab from './logistics/AnalyticsTab'
import ExceptionsTab from './logistics/ExceptionsTab'
import ReturnsAdminTab from './shared/ReturnsAdminTab'

export default function LogisticsManagerConsole() {
  const { user } = useAuth()
  const role = user?.role?.toUpperCase() ?? ''

  const [activeTab,      setActiveTab]      = useState<ManagerTab>('overview')
  const [fulfillments,   setFulfillments]   = useState<any[]>([])
  const [depots,         setDepots]         = useState<any[]>([])
  const [zones,          setZones]          = useState<any[]>([])
  const [merchants,      setMerchants]      = useState<any[]>([])
  const [exceptions,     setExceptions]     = useState<any[]>([])
  const [returnsCount,   setReturnsCount]   = useState(0)
  const [loading,        setLoading]        = useState(true)
  const [error,          setError]          = useState<any>(null)

  // After booking merge, orders at these statuses may have been delivered
  // without the booking status being updated — check their event history.
  const EVT_CHECK_STATUSES = new Set(['PENDING', 'BOOKED', 'CONFIRMED', 'IN_TRANSIT'])

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const [fRes, dRes, zRes, mRes, bRes, openExRes, escalatedExRes, retRes] = await Promise.allSettled([
        managerService.getAllFulfillments(),
        managerService.getAllDepots(),
        managerService.getAllZones(),
        managerService.getAllMerchants(),
        pricingService.getAllBookings(),
        driverService.getOpenExceptions(),
        driverService.getEscalatedExceptions(),
        pricingService.getAllReturns(),
      ])
      const rawFulfillments = fRes.status === 'fulfilled' ? (Array.isArray(fRes.value.data) ? fRes.value.data : []) : []
      const bookings        = bRes.status === 'fulfilled' ? (Array.isArray(bRes.value.data) ? bRes.value.data : []) : []

      // Pass 1: bulk booking-status merge
      let merged = mergeBookingStatus(rawFulfillments, bookings)

      // Pass 2: for orders still at a low-rank status, fetch their event history.
      // A DELIVERED event means the driver confirmed delivery even if the booking
      // status field was never updated — mirrors deriveStatus() in TrackDeliveryTab.
      const evtCandidates = merged.filter(f => EVT_CHECK_STATUSES.has((f.status ?? '').toUpperCase()))
      if (evtCandidates.length > 0) {
        const evtResults = await Promise.all(
          evtCandidates.map(f =>
            driverService.getEventHistory(f.fulfillmentId ?? f.id).catch(() => ({ data: [] }))
          )
        )
        const deliveredByEvt  = new Set<string>()
        const failedByEvt     = new Set<string>()
        const returnedByEvt   = new Set<string>()
        const inTransitByEvt  = new Set<string>()
        const SIG_EVENTS      = ['FAILED', 'RETURNED', 'OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED']
        evtCandidates.forEach((f, idx) => {
          const evts: any[] = Array.isArray(evtResults[idx].data) ? evtResults[idx].data : []
          const fid = f.fulfillmentId ?? f.id
          if (evts.some(ev => (ev.eventType ?? '').toUpperCase() === 'DELIVERED')) {
            deliveredByEvt.add(fid)
          } else {
            // Use the most-recent significant event so FAILED/RETURNED shows correctly.
            // Handles retries: if OUT_FOR_DELIVERY comes after FAILED → IN_TRANSIT.
            const latestSig = [...evts]
              .sort((a, b) => new Date(b.timestamp ?? 0).getTime() - new Date(a.timestamp ?? 0).getTime())
              .find(ev => SIG_EVENTS.includes((ev.eventType ?? '').toUpperCase()))
            if (latestSig) {
              const et = (latestSig.eventType ?? '').toUpperCase()
              if (et === 'FAILED')                                                 failedByEvt.add(fid)
              else if (et === 'RETURNED')                                          returnedByEvt.add(fid)
              else if (['OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED'].includes(et)) inTransitByEvt.add(fid)
            }
          }
        })
        merged = merged.map(f => {
          const fid = f.fulfillmentId ?? f.id
          if (deliveredByEvt.has(fid))  return { ...f, status: 'DELIVERED' }
          if (failedByEvt.has(fid))     return { ...f, status: 'FAILED' }
          if (returnedByEvt.has(fid))   return { ...f, status: 'RETURNED' }
          if (inTransitByEvt.has(fid))  return { ...f, status: 'IN_TRANSIT' }
          return f
        })
      }

      setFulfillments(merged)
      setReturnsCount(retRes.status === 'fulfilled' ? (Array.isArray(retRes.value.data) ? retRes.value.data.length : 0) : 0)
      setDepots(dRes.status === 'fulfilled' ? (dRes.value.data ?? []) : [])
      setZones(zRes.status === 'fulfilled' ? (Array.isArray(zRes.value.data) ? zRes.value.data : []) : [])
      setMerchants(mRes.status === 'fulfilled' ? (Array.isArray(mRes.value.data) ? mRes.value.data : []) : [])

      // Merge open + escalated exceptions, deduplicate by exceptionId
      const openEx      = openExRes.status      === 'fulfilled' ? (openExRes.value.data      ?? []) : []
      const escalatedEx = escalatedExRes.status === 'fulfilled' ? (escalatedExRes.value.data ?? []) : []
      const seen = new Set<number>()
      setExceptions([...openEx, ...escalatedEx].filter(e => {
        if (seen.has(e.exceptionId)) return false
        seen.add(e.exceptionId); return true
      }))
    } catch (e) { setError(e) }
    finally { setLoading(false) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load() }, [load])

  if (loading) return <LoadingSpinner message="Loading manager console…" />
  if (error)   return <ApiError message={error?.response?.data?.message || error?.message} status={error?.response?.status} onRetry={load} />

  const tabs: { id: ManagerTab; label: string; icon: string }[] = [
    {
      id: 'overview', label: 'Overview',
      icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    },
    {
      id: 'fulfillments', label: 'Fulfillments',
      icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
    },
    {
      id: 'operations', label: 'Operations',
      icon: 'M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z',
    },
    {
      id: 'fleet', label: 'Fleet Management',
      icon: 'M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12',
    },
    {
      id: 'analytics', label: 'Analytics',
      icon: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z',
    },
    {
      id: 'exceptions' as ManagerTab, label: `Exceptions${exceptions.length > 0 ? ` (${exceptions.length})` : ''}`,
      icon: 'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z',
    },
    {
      id: 'returns' as ManagerTab, label: 'Returns',
      icon: 'M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3',
    },
  ]

  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(role)

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-slate-800 font-bold text-xl">Logistics Manager Console</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {fulfillments.length} order{fulfillments.length !== 1 ? 's' : ''} ·{' '}
            {depots.length} depot{depots.length !== 1 ? 's' : ''} ·{' '}
            {zones.length} zone{zones.length !== 1 ? 's' : ''} ·{' '}
            {merchants.length} merchant{merchants.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 border border-blue-200">
              Admin
            </span>
          )}
          <button onClick={load}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 text-xs hover:bg-slate-50 transition">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Tab navigation */}
      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 flex-wrap">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition flex-1 justify-center min-w-[120px] ${
              activeTab === tab.id
                ? 'bg-white text-blue-700 shadow-sm border border-slate-200'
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
        {activeTab === 'overview'     && <OverviewTab fulfillments={fulfillments} depots={depots} zones={zones} merchants={merchants} returnsCount={returnsCount} onTabChange={setActiveTab} />}
        {activeTab === 'fulfillments' && <FulfillmentsTab fulfillments={fulfillments} merchants={merchants} onRefresh={load} />}
        {activeTab === 'operations'   && <OperationsTab depots={depots} zones={zones} onRefresh={load} />}
        {activeTab === 'fleet'        && <FleetTab />}
        {activeTab === 'analytics'    && <AnalyticsTab />}
        {activeTab === 'exceptions'   && <ExceptionsTab exceptions={exceptions} onRefresh={load} />}
        {activeTab === 'returns'      && <ReturnsAdminTab />}
      </div>
    </div>
  )
}
