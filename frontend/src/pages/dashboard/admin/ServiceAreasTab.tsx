import { useState, useEffect, useCallback } from 'react'
import StatusPill from '../../../components/StatusPill'
import { managerService } from '../../../api/services/managerService'
import { KpiCard, SectionHeader } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

export default function ServiceAreasTab() {
  const [zones,    setZones]    = useState<any[]>([])
  const [loading,  setLoading]  = useState(true)
  const [togglingId, setTogglingId] = useState<any>(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await managerService.getAllZones()
      setZones(r.data ?? [])
    } catch { setZones([]) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const toggleStatus = async (zone: any) => {
    const id = zone.zoneId ?? zone.id
    const next = (zone.status ?? '').toUpperCase() === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    setTogglingId(id); setMsg(''); setErr('')
    try {
      await managerService.updateZoneStatus(id, next)
      setMsg(`Zone "${zone.name}" set to ${next}`)
      load()
    } catch (ex: unknown) { setErr(getErrorMessage(ex)) }
    finally { setTogglingId(null) }
  }

  const activeCount   = zones.filter(z => (z.status ?? '').toUpperCase() === 'ACTIVE').length
  const inactiveCount = zones.length - activeCount

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <KpiCard label="Total Zones"    value={zones.length}  sub="Defined service areas" color="text-slate-900"    icon="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
        <KpiCard label="Active Zones"   value={activeCount}   sub="Accepting deliveries"  color="text-emerald-600"  icon="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        <KpiCard label="Inactive Zones" value={inactiveCount} sub="Temporarily disabled"  color="text-slate-500"    icon="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">Service Zone Registry</h2>
            <p className="text-slate-400 text-xs mt-0.5">Configure delivery coverage areas and SLA rules</p>
          </div>
          <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs hover:bg-slate-50 transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>
        </div>

        {msg && <div className="mx-6 mt-3 px-4 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">✓ {msg}</div>}
        <div className="mx-6 mt-3"><ErrorBanner message={err} onDismiss={() => setErr('')} /></div>

        {loading ? (
          <div className="flex justify-center py-10"><div className="w-5 h-5 border-2 border-slate-300 border-t-blue-500 rounded-full animate-spin" /></div>
        ) : zones.length === 0 ? (
          <div className="flex flex-col items-center py-12 gap-3 text-center px-6">
            <svg className="w-12 h-12 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
            </svg>
            <p className="text-slate-500 text-sm font-medium">No service zones configured yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Zone ID', 'Name', 'Postal Codes', 'Capacity/Slot', 'Timezone', 'Status', 'Toggle'].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {zones.map((z: any) => {
                  const id = z.zoneId ?? z.id
                  const isActive = (z.status ?? '').toUpperCase() === 'ACTIVE'
                  let postalPreview = '—'
                  try {
                    const arr = JSON.parse(z.postalCodesJson ?? '[]')
                    postalPreview = Array.isArray(arr) && arr.length > 0
                      ? `${arr.slice(0,3).join(', ')}${arr.length > 3 ? ` +${arr.length-3}` : ''}`
                      : (z.postalCodesJson ?? '—')
                  } catch { postalPreview = z.postalCodesJson ?? '—' }
                  return (
                    <tr key={id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-400">{id ?? '—'}</td>
                      <td className="px-5 py-3.5 text-slate-800 font-semibold">{z.name ?? '—'}</td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs max-w-[160px] truncate" title={z.postalCodesJson ?? ''}>
                        {postalPreview}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 text-sm">{z.capacityPerSlot ?? '—'}</td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs">{z.timeZone ?? '—'}</td>
                      <td className="px-5 py-3.5">
                        <StatusPill status={isActive ? 'success' : 'inactive'} label={z.status ?? '—'} />
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          onClick={() => toggleStatus(z)}
                          disabled={togglingId === id}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                            isActive
                              ? 'bg-slate-100 text-slate-600 hover:bg-red-100 hover:text-red-700'
                              : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                          } disabled:opacity-50`}>
                          {togglingId === id ? '…' : isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
