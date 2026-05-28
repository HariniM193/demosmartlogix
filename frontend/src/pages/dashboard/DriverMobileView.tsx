import { useState, useEffect, useCallback } from 'react'
import LoadingSpinner from '../../components/LoadingSpinner'
import ApiError from '../../components/ApiError'
import { manifestService } from '../../api/services/manifestService'
import { driverService } from '../../api/services/driverService'
import { useAuth } from '../../context/AuthContext'
import { DriverTab, DLQ_THRESHOLD } from './driver/shared'
import RouteTab from './driver/RouteTab'
import TrackingTab from './driver/TrackingTab'
import ExceptionsTab from './driver/ExceptionsTab'
import PodHistoryTab from './driver/PodHistoryTab'

export default function DriverMobileView() {
  const { user } = useAuth()
  const role     = user?.role?.toUpperCase() ?? ''
  const isAdmin  = ['ADMIN', 'SUPER_ADMIN'].includes(role)
  // Resolve the driver's identifier: prefer any driverId the backend returned
  // at login, then fall back to the auth username stored as user.name.
  const driverId = user?.driverId ?? user?.name ?? user?.username ?? ''

  const [activeTab,           setActiveTab]           = useState<DriverTab>('route')
  const [manifests,   setManifests]   = useState<any[]>([])
  const [exceptions,  setExceptions]  = useState<any[]>([])
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState<any>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const [m, ex] = await Promise.allSettled([
        // Always call search({}) — for admins the backend returns all manifests;
        // for drivers the backend JWT-filters to their own manifests automatically.
        // Passing driverId as a query param can conflict with backend JWT filtering
        // when the carrier's driverId string differs from the auth username, which
        // causes the search to return an empty result even though manifests exist.
        manifestService.search({}),
        (!isAdmin && driverId) ? driverService.getMyExceptions(driverId) : Promise.resolve({ data: [] }),
      ])

      const allManifests: any[] = m.status === 'fulfilled' ? (m.value.data ?? []) : []

      // For non-admin drivers: filter client-side so only their own manifests are
      // shown — handles the case where the backend returns all manifests to any role.
      const visibleManifests = (!isAdmin && driverId)
        ? allManifests.filter((man: any) => man.driverId === driverId)
        : allManifests

      // If client-side filter produced nothing (e.g. carrier driverId differs from
      // auth username), show all returned manifests rather than a blank screen.
      setManifests(
        (!isAdmin && driverId && visibleManifests.length === 0)
          ? allManifests
          : visibleManifests
      )
      setExceptions(ex.status === 'fulfilled' ? (ex.value.data ?? []) : [])
      if (m.status === 'rejected') setError(m.reason)
    } catch (e) { setError(e) }
    finally { setLoading(false) }
  }, [isAdmin, driverId])

  useEffect(() => { load() }, [load])

  if (loading) return <LoadingSpinner message="Loading driver dashboard…" />
  if (error)   return <ApiError message={error?.response?.data?.message || error?.message} status={error?.response?.status} onRetry={load} />

  // Derived KPIs
  const activeManifestCount = manifests.filter(m => ['STARTED', 'IN_TRANSIT', 'DISPATCHED'].includes(m.status?.toUpperCase() ?? '')).length
  const totalStops  = manifests.flatMap(m => m.stops ?? []).length
  const doneStops   = manifests.flatMap(m => m.stops ?? []).filter((s: any) => s.status?.toUpperCase() === 'COMPLETED').length
  const openExceptions      = exceptions.filter(ex => (ex.status ?? '').toUpperCase() === 'OPEN')
  const escalatedExceptions = exceptions.filter(ex => (ex.status ?? '').toUpperCase() === 'ESCALATED')
  const dlqCount            = escalatedExceptions.length
  const excBadge            = exceptions.length

  const kpis = [
    { label: 'Active Routes',   value: activeManifestCount,        sub: `${manifests.length} total`,    dot: 'bg-teal-500',    alert: false },
    { label: 'Stops Complete',  value: doneStops,                  sub: `of ${totalStops}`,             dot: 'bg-emerald-500', alert: false },
    { label: 'Open Exceptions', value: openExceptions.length,      sub: 'active',                       dot: 'bg-amber-500',   alert: false },
    { label: 'Escalated',       value: escalatedExceptions.length, sub: 'needs attention',              dot: escalatedExceptions.length > 0 ? 'bg-red-500' : 'bg-slate-400', alert: escalatedExceptions.length > 0 },
  ]

  const tabs: { id: DriverTab; label: string; icon: React.ReactNode; badge?: number; badgeColor?: string }[] = [
    {
      id: 'route', label: 'My Route',
      icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c-.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" /></svg>,
      badge: activeManifestCount > 0 ? activeManifestCount : undefined, badgeColor: 'bg-teal-100 text-teal-700',
    },
    {
      id: 'tracking', label: 'Tracking',
      icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" /></svg>,
    },
    {
      id: 'exceptions', label: 'Exceptions',
      icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /></svg>,
      badge: excBadge > 0 ? excBadge : undefined, badgeColor: dlqCount > 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700',
    },
    {
      id: 'pod', label: 'POD History',
      icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" /><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" /></svg>,
    },
  ]

  return (
    <div className="space-y-0">
      {/* ── Header ── */}
      <div className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-slate-900 font-bold text-xl">Driver Dashboard</h1>
            <p className="text-slate-400 text-sm mt-0.5">
              {isAdmin ? 'Admin view · All drivers' : `Driver: ${driverId || '—'}`}
            </p>
          </div>
          <button onClick={load}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" /></svg>
            Refresh
          </button>
        </div>

        {/* KPI grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">
          {kpis.map(k => (
            <div key={k.label} className={`bg-white rounded-xl p-5 border shadow-sm ${k.alert ? 'border-red-200' : 'border-slate-200'}`}>
              <div className={`w-2 h-2 rounded-full ${k.dot} mb-1`} />
              <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{k.label}</p>
              <p className={`text-2xl font-bold mt-1 ${k.alert ? 'text-red-600' : 'text-slate-900'}`}>{k.value}</p>
              <p className="text-slate-400 text-xs mt-1">{k.sub}</p>
            </div>
          ))}
        </div>

        {/* Tab nav */}
        <div className="flex gap-1 mt-5 -mb-5 overflow-x-auto">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition whitespace-nowrap
                ${activeTab === t.id
                  ? 'border-teal-600 text-teal-600 bg-teal-50/50'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}>
              <span className={activeTab === t.id ? 'text-teal-600' : 'text-slate-400'}>{t.icon}</span>
              {t.label}
              {t.badge != null && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${t.badgeColor ?? 'bg-teal-100 text-teal-700'}`}>
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tab content ── */}
      <div className="p-6">
        {activeTab === 'route'      && <RouteTab manifests={manifests} driverId={driverId} isAdmin={isAdmin} onRefresh={load} />}
        {activeTab === 'tracking'   && <TrackingTab manifests={manifests} driverId={driverId} />}
        {activeTab === 'exceptions' && <ExceptionsTab exceptions={exceptions} driverId={driverId} onRefresh={load} />}
        {activeTab === 'pod'        && <PodHistoryTab manifests={manifests} driverId={driverId} />}
      </div>
    </div>
  )
}
