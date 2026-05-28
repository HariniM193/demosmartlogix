import { useState, useEffect } from 'react'
import StatusPill from '../../../components/StatusPill'
import { manifestService } from '../../../api/services/manifestService'
import { carrierService } from '../../../api/services/carrierService'
import { manifestStatusVariant } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── Assign Driver/Vehicle Modal ───────────────────────────────────────────────
function AssignModal({ manifest, onClose, onSaved }: { manifest: any; onClose: () => void; onSaved: () => void }) {
  const [driverId,  setDriverId]  = useState(manifest.driverId  ?? '')
  const [vehicleId, setVehicleId] = useState(manifest.vehicleId ?? '')
  const [drivers,   setDrivers]   = useState<any[]>([])
  const [vehicles,  setVehicles]  = useState<any[]>([])
  const [saving,    setSaving]    = useState(false)
  const [err,       setErr]       = useState('')

  useEffect(() => {
    carrierService.getAvailableDrivers()
      .then(r => setDrivers(Array.isArray(r.data) ? r.data : []))
      .catch(() => {})
    carrierService.getAvailableVehicles()
      .then(r => setVehicles(Array.isArray(r.data) ? r.data : []))
      .catch(() => {})
  }, [])

  const handleSave = async () => {
    setSaving(true); setErr('')
    try {
      await manifestService.updateDetails(manifest.manifestId ?? manifest.id, {
        driverId:  driverId  || null,
        vehicleId: vehicleId || null,
      })
      onSaved()
      onClose()
    } catch (e: unknown) {
      setErr(getErrorMessage(e))
    } finally { setSaving(false) }
  }

  const inp = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-violet-500'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200">
        <div className="bg-violet-700 px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold text-sm">Assign Driver & Vehicle</h3>
            <p className="text-violet-200 text-xs mt-0.5 font-mono">{manifest.manifestId ?? manifest.id}</p>
          </div>
          <button onClick={onClose} className="text-violet-200 hover:text-white">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <ErrorBanner message={err} onDismiss={() => setErr('')} />
          <div>
            <label className="text-slate-500 text-xs font-medium block mb-1.5">Driver</label>
            <select value={driverId} onChange={e => setDriverId(e.target.value)} className={inp}>
              <option value="">— No driver assigned —</option>
              {drivers.map((d: any) => (
                <option key={d.driverId ?? d.id} value={d.driverId ?? d.id}>
                  {d.driverId ?? d.id}{d.phone ? ` · ${d.phone}` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-slate-500 text-xs font-medium block mb-1.5">Vehicle</label>
            <select value={vehicleId} onChange={e => setVehicleId(e.target.value)} className={inp}>
              <option value="">— No vehicle assigned —</option>
              {vehicles.map((v: any) => (
                <option key={v.vehicleId ?? v.id} value={v.vehicleId ?? v.id}>
                  {v.vehicleId ?? v.id}{v.type ? ` · ${v.type}` : ''}{v.capacityKg ? ` · ${v.capacityKg} kg` : ''}
                </option>
              ))}
            </select>
          </div>
          <p className="text-slate-400 text-xs">Only available before dispatch. Updates will reflect immediately.</p>
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex gap-3">
          <button onClick={onClose}
            className="flex-1 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition disabled:opacity-60">
            {saving ? 'Saving…' : 'Save Assignment'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function ManifestsTab({ manifests, onRefresh }: { manifests: any[]; loading: boolean; onRefresh?: () => void }) {
  const [selected,    setSelected]    = useState<any>(null)
  const [detail,      setDetail]      = useState<any>(null)
  const [detailLoad,  setDetailLoad]  = useState(false)
  const [search,      setSearch]      = useState('')
  const [assigningManifest, setAssigningManifest] = useState<any>(null)
  const [statusFilter,setStatusFilter]= useState('ALL')

  const loadDetail = async (id: string | number) => {
    setDetailLoad(true)
    try {
      const res = await manifestService.getById(id)
      setDetail(res.data)
    } catch { setDetail(null) }
    finally { setDetailLoad(false) }
  }

  const selectManifest = (m: any) => {
    setSelected(m)
    loadDetail(m.manifestId ?? m.id)
  }

  const allStatuses = ['ALL', ...new Set(manifests.map(m => (m.status ?? 'UNKNOWN').toUpperCase()))]

  const filtered = manifests.filter(m => {
    const matchStatus = statusFilter === 'ALL' || (m.status ?? '').toUpperCase() === statusFilter
    const q = search.trim().toLowerCase()
    const matchSearch = !q ||
      String(m.manifestId ?? m.id ?? '').toLowerCase().includes(q) ||
      (m.driverId  ?? '').toLowerCase().includes(q) ||
      (m.vehicleId ?? '').toLowerCase().includes(q) ||
      (m.status    ?? '').toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  const stopStatusDot = (s: string) => {
    const u = (s ?? '').toUpperCase()
    if (u === 'DELIVERED' || u === 'COMPLETED') return 'bg-emerald-500'
    if (u === 'IN_PROGRESS') return 'bg-blue-500'
    if (u === 'FAILED')      return 'bg-red-500'
    return 'bg-slate-300'
  }

  return (
    <div className="space-y-4">
      {assigningManifest && (
        <AssignModal
          manifest={assigningManifest}
          onClose={() => setAssigningManifest(null)}
          onSaved={() => { setAssigningManifest(null); onRefresh?.() }}
        />
      )}

      {/* Manifest list */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">Assigned Manifests</h2>
            <p className="text-slate-400 text-xs mt-0.5">
              {manifests.length} manifest{manifests.length !== 1 ? 's' : ''} · click any row to view stops
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-violet-500 bg-white text-slate-600">
              {allStatuses.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none"
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search manifests…"
                className="pl-7 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 w-44" />
            </div>
          </div>
        </div>

        {manifests.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-slate-400 text-sm">No manifests found.</p>
            <p className="text-slate-300 text-xs mt-1">Manifests are created by the Dispatcher and assigned to drivers.</p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Manifest ID','Status','Driver','Vehicle','Scheduled Date','Stops',''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(m => {
                  const mid = m.manifestId ?? m.id
                  const isSelected = (selected?.manifestId ?? selected?.id) === mid
                  return (
                    <tr key={mid} onClick={() => selectManifest(m)}
                      className={`cursor-pointer transition-colors ${isSelected ? 'bg-violet-50' : 'hover:bg-slate-50'}`}>
                      <td className="px-4 py-2.5 font-mono font-bold text-violet-700 whitespace-nowrap">
                        {isSelected && <span className="inline-block w-1.5 h-1.5 rounded-full bg-violet-500 mr-1.5 mb-0.5" />}
                        {mid}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <StatusPill status={manifestStatusVariant(m.status)} label={m.status ?? '—'} />
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{m.driverId ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{m.vehicleId ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                        {m.scheduledDate ? new Date(m.scheduledDate).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 font-semibold">
                        {Array.isArray(m.stops) ? m.stops.length : (m.stopCount ?? '—')}
                      </td>
                      <td className="px-4 py-2.5" onClick={e => e.stopPropagation()}>
                        {['OPTIMIZED', 'MANUALLY_OPTIMIZED', 'GENERATED'].includes((m.status ?? '').toUpperCase()) && (
                          <button
                            onClick={() => setAssigningManifest(m)}
                            className="px-2.5 py-1 rounded-lg bg-violet-100 hover:bg-violet-200 text-violet-700 text-[10px] font-semibold transition whitespace-nowrap">
                            Assign
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {filtered.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-6 text-center text-slate-400">No manifests match your filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail panel */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        {!selected && (
          <p className="text-slate-400 text-xs text-center py-4">← Select a manifest above to view its stops and details.</p>
        )}
        {selected && detailLoad && (
          <div className="flex items-center gap-2 justify-center py-6">
            <div className="w-4 h-4 border-2 border-slate-300 border-t-violet-500 rounded-full animate-spin" />
            <span className="text-slate-500 text-sm">Loading manifest details…</span>
          </div>
        )}
        {detail && !detailLoad && (() => {
          const stops: any[] = Array.isArray(detail.stops) ? detail.stops : []
          return (
            <div className="space-y-5">
              {/* Header summary */}
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Manifest Summary</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div><p className="text-slate-400">Manifest ID</p><p className="font-mono font-bold text-violet-700">{detail.manifestId ?? detail.id}</p></div>
                  <div><p className="text-slate-400">Status</p><StatusPill status={manifestStatusVariant(detail.status)} label={detail.status ?? '—'} /></div>
                  <div><p className="text-slate-400">Driver</p><p className="text-slate-700 font-medium">{detail.driverId ?? '—'}</p></div>
                  <div><p className="text-slate-400">Vehicle</p><p className="text-slate-700 font-medium">{detail.vehicleId ?? '—'}</p></div>
                  <div><p className="text-slate-400">Scheduled Date</p><p className="text-slate-700">{detail.scheduledDate ? new Date(detail.scheduledDate).toLocaleDateString() : '—'}</p></div>
                  <div><p className="text-slate-400">Max Capacity</p><p className="text-slate-700">{detail.maxCapacityKg != null ? `${detail.maxCapacityKg} kg` : '—'}</p></div>
                  <div><p className="text-slate-400">Depot</p><p className="text-slate-700">{detail.depotId ?? '—'}</p></div>
                  <div><p className="text-slate-400">Total Stops</p><p className="text-slate-700 font-bold">{stops.length}</p></div>
                </div>
              </div>

              {/* Stops list */}
              {stops.length === 0 ? (
                <p className="text-slate-400 text-xs text-center py-4">No stops recorded for this manifest.</p>
              ) : (
                <div>
                  <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-3">
                    Stops ({stops.length})
                  </p>
                  <div className="space-y-2">
                    {stops.map((stop: any, idx: number) => (
                      <div key={stop.stopId ?? stop.fulfillmentId ?? idx}
                        className="flex items-start gap-3 px-4 py-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition">
                        <div className="w-6 h-6 rounded-full bg-violet-100 text-violet-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-violet-700">{stop.fulfillmentId ?? '—'}</span>
                            <span className={`w-2 h-2 rounded-full shrink-0 ${stopStatusDot(stop.status)}`} />
                            <span className="text-xs text-slate-600 font-medium">{stop.status ?? 'PENDING'}</span>
                          </div>
                          {(stop.lat || stop.lng) && (
                            <p className="text-[11px] text-slate-400 mt-0.5">📍 {stop.lat?.toFixed(4)}, {stop.lng?.toFixed(4)}</p>
                          )}
                          {stop.deliveryWindowStart && (
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Window: {new Date(stop.deliveryWindowStart).toLocaleString()}
                              {stop.deliveryWindowEnd && ` – ${new Date(stop.deliveryWindowEnd).toLocaleString()}`}
                            </p>
                          )}
                          {stop.weight && <p className="text-[11px] text-slate-400 mt-0.5">Weight: {stop.weight} kg</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })()}
      </div>
    </div>
  )
}
