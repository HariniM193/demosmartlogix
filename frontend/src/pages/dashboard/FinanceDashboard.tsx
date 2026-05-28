import { useState, useEffect, useCallback } from 'react'
import LoadingSpinner from '../../components/LoadingSpinner'
import ApiError from '../../components/ApiError'
import { carrierService } from '../../api/services/carrierService'
import { pricingService } from '../../api/services/pricingService'
import { FinanceTab } from './finance/shared'
import OverviewTab from './finance/OverviewTab'
import SettlementsTab from './finance/SettlementsTab'
import BookingsTab from './finance/BookingsTab'
import ReturnsTab from './finance/ReturnsTab'
import ReportsTab from './finance/ReportsTab'

export default function FinanceDashboard() {
  const [tab,        setTab]        = useState<FinanceTab>('overview')
  const [rows,       setRows]       = useState<any[]>([])
  const [carriers,   setCarriers]   = useState<any[]>([])
  const [bookings,   setBookings]   = useState<any[]>([])
  const [returns_,   setReturns]    = useState<any[]>([])
  const [reconciled, setReconciled] = useState<Record<string, boolean>>({})
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState<any>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const [carriersRes, settlementsRes, bookingsRes, returnsRes] = await Promise.allSettled([
        carrierService.getAll(),
        pricingService.getAllSettlements(),
        pricingService.getAllBookings(),
        pricingService.getAllReturns(),
      ])

      const allCarriers: any[] = carriersRes.status === 'fulfilled' ? (carriersRes.value.data ?? []) : []
      setCarriers(allCarriers)
      const carrierMap: Record<string, any> = {}
      allCarriers.forEach((c: any) => { carrierMap[c.carrierId] = c })

      let settlements: any[] = []
      if (settlementsRes.status === 'fulfilled') {
        settlements = settlementsRes.value.data ?? []
      } else {
        // Fallback: fetch per-carrier if the global endpoint isn't available
        const perCarrier = await Promise.allSettled(
          allCarriers.map(async (c: any) => {
            try { return (await pricingService.getCarrierSettlements(c.carrierId)).data ?? [] }
            catch { return [] }
          })
        )
        settlements = perCarrier.flatMap(r => r.status === 'fulfilled' ? r.value : [])
      }

      const allRows = settlements.map((s: any) => ({
        carrier:    carrierMap[s.carrierId] ?? { carrierId: s.carrierId, name: s.carrierId },
        settlement: s,
      }))
      setRows(allRows)

      // Seed reconciled from settlement status
      const rec: Record<string, boolean> = {}
      allRows.forEach(({ settlement: s }: any) => {
        rec[s.settleId] = ['VALIDATED', 'PAID', 'APPROVED'].includes(s.status?.toUpperCase() ?? '')
      })
      setReconciled(rec)

      setBookings(bookingsRes.status === 'fulfilled' ? (bookingsRes.value.data ?? []) : [])
      setReturns(returnsRes.status  === 'fulfilled' ? (returnsRes.value.data  ?? []) : [])
    } catch (e) { setError(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  if (loading) return <LoadingSpinner message="Loading financial data…" />
  if (error)   return <ApiError message={error?.response?.data?.message || error?.message} status={error?.response?.status} onRetry={load} />

  const disputedCount = rows.filter(({ settlement: s }) => ['DISCREPANCY', 'DISPUTED'].includes(s.status?.toUpperCase())).length
  const pendingCount  = rows.filter(({ settlement: s }) => ['GENERATED', 'PENDING', 'VALIDATED'].includes(s.status?.toUpperCase() ?? '')).length

  const tabs: { id: FinanceTab; label: string; badge?: number; badgeColor?: string }[] = [
    { id: 'overview',    label: 'Overview' },
    { id: 'settlements', label: 'Settlements', badge: disputedCount > 0 ? disputedCount : undefined, badgeColor: 'bg-red-100 text-red-700' },
    { id: 'bookings',    label: 'Bookings',    badge: bookings.length > 0 ? bookings.length : undefined },
    { id: 'returns',     label: 'Returns',     badge: returns_.length  > 0 ? returns_.length  : undefined },
    { id: 'reports',     label: 'Reports & Audit' },
  ]

  return (
    <div className="space-y-0">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-slate-900 font-bold text-xl">Finance Dashboard</h1>
            <p className="text-slate-400 text-sm mt-0.5">Settlements · Bookings · Returns · Reports</p>
          </div>
          <button onClick={load}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" /></svg>
            Refresh
          </button>
        </div>

        {/* Tab nav */}
        <div className="flex gap-1 mt-5 -mb-5 overflow-x-auto">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition whitespace-nowrap
                ${tab === t.id
                  ? 'border-teal-600 text-teal-600 bg-teal-50/50'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}>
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

      {/* Tab content */}
      <div className="p-6">
        {tab === 'overview' && (
          <OverviewTab
            rows={rows} bookings={bookings} returns_={returns_}
            disputedCount={disputedCount} pendingCount={pendingCount}
            onTabChange={setTab}
          />
        )}
        {tab === 'settlements' && (
          <SettlementsTab
            rows={rows} carriers={carriers}
            reconciled={reconciled}
            onToggleReconciled={id => setReconciled(r => ({ ...r, [id]: !r[id] }))}
            onRefresh={load}
          />
        )}
        {tab === 'bookings' && <BookingsTab bookings={bookings} onRefresh={load} />}
        {tab === 'returns'  && <ReturnsTab  returns_={returns_} onRefresh={load} />}
        {tab === 'reports'  && <ReportsTab />}
      </div>
    </div>
  )
}
