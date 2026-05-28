import { useState, useEffect, useCallback } from 'react'
import LoadingSpinner from '../../components/LoadingSpinner'
import ApiError from '../../components/ApiError'
import { manifestService } from '../../api/services/manifestService'
import { driverService } from '../../api/services/driverService'
import { carrierService } from '../../api/services/carrierService'
import { useAuth } from '../../context/AuthContext'
import { DispatcherTab, DLQ_THRESHOLD } from './dispatcher/shared'
import OverviewTab from './dispatcher/OverviewTab'
import ManifestsTab from './dispatcher/ManifestsTab'
import FleetTab from './dispatcher/FleetTab'
import ExceptionsTab from './dispatcher/ExceptionsTab'
import ReturnsAdminTab from './shared/ReturnsAdminTab'

export default function DispatcherPlannerDashboard() {
  const { user } = useAuth()
  const role    = user?.role?.toUpperCase() ?? ''
  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(role)

  const [activeTab, setActiveTab] = useState<DispatcherTab>('overview')

  const [manifests,  setManifests]  = useState<any[]>([])
  const [exceptions, setExceptions] = useState<any[]>([])
  const [drivers,    setDrivers]    = useState<any[]>([])
  const [vehicles,   setVehicles]   = useState<any[]>([])
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState<any>(null)

  const [filterStatus,   setFilterStatus]   = useState('')
  const [filterDriverId, setFilterDriverId] = useState('')
  const [filterDate,     setFilterDate]     = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    const params: Record<string, string> = {}
    if (filterStatus)   params.status   = filterStatus
    if (filterDriverId) params.driverId = filterDriverId
    if (filterDate)     params.date     = filterDate
    try {
      const [m, openEx, escalatedEx, dr, ve] = await Promise.allSettled([
        manifestService.search(params),
        driverService.getOpenExceptions(),
        driverService.getEscalatedExceptions(),
        carrierService.getAllDrivers(),
        carrierService.getAllVehicles(),
      ])
      setManifests(m.status === 'fulfilled' ? m.value.data ?? [] : [])

      // Merge OPEN + ESCALATED so DLQ items (retryCount ≥ 3, status=ESCALATED)
      // appear in the exceptions tab alongside OPEN ones.
      const open      = openEx.status      === 'fulfilled' ? (openEx.value.data      ?? []) : []
      const escalated = escalatedEx.status === 'fulfilled' ? (escalatedEx.value.data ?? []) : []
      // Deduplicate by exceptionId in case an item appears in both lists
      const seen = new Set<number>()
      const merged = [...open, ...escalated].filter(ex => {
        if (seen.has(ex.exceptionId)) return false
        seen.add(ex.exceptionId)
        return true
      })
      setExceptions(merged)

      setDrivers(dr.status  === 'fulfilled' ? dr.value.data ?? [] : [])
      setVehicles(ve.status === 'fulfilled' ? ve.value.data ?? [] : [])
      if (m.status === 'rejected') setError(m.reason)
    } catch (e) { setError(e) }
    finally { setLoading(false) }
  }, [filterStatus, filterDriverId, filterDate])

  useEffect(() => { load() }, [load])

  const dlqCount    = exceptions.filter(ex => (ex.retryCount ?? 0) >= DLQ_THRESHOLD).length
  const activeCount = manifests.filter(m => ['STARTED', 'DISPATCHED'].includes(m.status?.toUpperCase())).length

  if (loading) return <LoadingSpinner message="Loading dispatcher dashboard…" />
  if (error)   return <ApiError message={error?.response?.data?.message || error?.message} status={error?.response?.status} onRetry={load} />

  const tabs: { id: DispatcherTab; label: string; badge?: number; badgeColor?: string }[] = [
    { id: 'overview',   label: 'Overview' },
    { id: 'manifests',  label: 'Manifests', badge: activeCount > 0 ? activeCount : undefined, badgeColor: 'bg-blue-600' },
    { id: 'fleet',      label: 'Fleet' },
    { id: 'exceptions', label: 'Exceptions', badge: dlqCount > 0 ? dlqCount : (exceptions.length > 0 ? exceptions.length : undefined), badgeColor: dlqCount > 0 ? 'bg-red-600' : 'bg-amber-500' },
    { id: 'returns',    label: 'Returns' },
  ]

  return (
    <div className="space-y-0">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-slate-900 font-bold text-xl tracking-tight">Dispatcher Dashboard</h1>
            <p className="text-slate-500 text-sm mt-0.5">Manifest planning, fleet management, and exception resolution</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${isAdmin ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'}`}>
              {isAdmin ? 'Admin' : 'Dispatcher'}
            </span>
            {user?.name && (
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">{user.name}</span>
            )}
          </div>
        </div>

        {/* Tab nav */}
        <div className="flex gap-1 mt-5 -mb-px">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`relative flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition ${
                activeTab === t.id
                  ? 'border-blue-600 text-blue-700 bg-blue-50/60'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}>
              {t.label}
              {t.badge != null && (
                <span className={`px-1.5 py-0.5 rounded-full text-white text-[10px] font-bold leading-none ${t.badgeColor}`}>
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="p-6">
        {activeTab === 'overview' && (
          <OverviewTab
            manifests={manifests}
            exceptions={exceptions}
            drivers={drivers}
            vehicles={vehicles}
            onTabChange={setActiveTab}
          />
        )}
        {activeTab === 'manifests' && (
          <ManifestsTab
            manifests={manifests}
            exceptions={exceptions}
            filterStatus={filterStatus}
            filterDriverId={filterDriverId}
            filterDate={filterDate}
            setFilterStatus={setFilterStatus}
            setFilterDriverId={setFilterDriverId}
            setFilterDate={setFilterDate}
            onRefresh={load}
            isAdmin={isAdmin}
          />
        )}
        {activeTab === 'fleet' && (
          <FleetTab
            drivers={drivers}
            vehicles={vehicles}
            onRefresh={load}
          />
        )}
        {activeTab === 'exceptions' && (
          <ExceptionsTab
            exceptions={exceptions}
            onRefresh={load}
          />
        )}
        {activeTab === 'returns' && <ReturnsAdminTab />}
      </div>
    </div>
  )
}
