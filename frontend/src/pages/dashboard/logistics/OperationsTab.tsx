import { useState } from 'react'
import StatusPill from '../../../components/StatusPill'
import { managerService } from '../../../api/services/managerService'
import { inp, lbl, ModalShell, DeleteConfirm } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── Depot Modal ────────────────────────────────────────────────────────────────
function DepotModal({ existing, onClose, onSaved }: { existing?: any; onClose: () => void; onSaved: () => void }) {
  const isEdit = !!existing
  const parseAddr = (j: string | undefined) => { try { return JSON.parse(j ?? '{}') } catch { return {} } }
  const parseCap  = (j: string | undefined) => { try { const p = JSON.parse(j ?? '{}'); return String(p.max ?? p.maxCapacity ?? '') } catch { return '' } }

  const addr = parseAddr(existing?.addressJson)
  const [name,     setName]     = useState(existing?.name   ?? '')
  const [street,   setStreet]   = useState(addr.street  ?? addr.address ?? '')
  const [city,     setCity]     = useState(addr.city    ?? '')
  const [state,    setState_]   = useState(addr.state   ?? '')
  const [country,  setCountry]  = useState(addr.country ?? '')
  const [latD,     setLatD]     = useState(String(addr.latitude  ?? addr.lat ?? ''))
  const [lonD,     setLonD]     = useState(String(addr.longitude ?? addr.lon ?? ''))
  const [timeZone, setTimeZone] = useState(existing?.timeZone ?? 'Asia/Kolkata')
  const [capacity, setCapacity] = useState(parseCap(existing?.capacityJson))
  const [status,   setStatus]   = useState(existing?.status ?? 'ACTIVE')
  const [saving,   setSaving]   = useState(false)
  const [err,      setErr]      = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setErr('')
    const body = {
      name,
      addressJson: JSON.stringify({
        street, city, state, country,
        ...(latD ? { latitude: Number(latD) } : {}),
        ...(lonD ? { longitude: Number(lonD) } : {}),
      }),
      timeZone,
      capacityJson: JSON.stringify({ max: capacity ? Number(capacity) : 0 }),
      status,
    }
    try {
      if (isEdit) await managerService.updateDepot(existing.id ?? existing.depotId, body)
      else        await managerService.createDepot(body)
      onSaved()
    } catch (ex: unknown) { setErr(getErrorMessage(ex)) }
    finally { setSaving(false) }
  }

  return (
    <ModalShell title={isEdit ? 'Edit Depot' : 'Register Depot'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={err} onDismiss={() => setErr('')} />
        <div>
          <label className={lbl}>Depot Name <span className="text-red-400">*</span></label>
          <input value={name} onChange={e => setName(e.target.value)} required placeholder="Chennai Hub" className={inp} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className={lbl}>Street</label>
            <input value={street} onChange={e => setStreet(e.target.value)} placeholder="123 Industrial Rd" className={inp} />
          </div>
          <div>
            <label className={lbl}>City</label>
            <input value={city} onChange={e => setCity(e.target.value)} placeholder="Chennai" className={inp} />
          </div>
          <div>
            <label className={lbl}>State</label>
            <input value={state} onChange={e => setState_(e.target.value)} placeholder="Tamil Nadu" className={inp} />
          </div>
          <div>
            <label className={lbl}>Country</label>
            <input value={country} onChange={e => setCountry(e.target.value)} placeholder="India" className={inp} />
          </div>
          <div>
            <label className={lbl}>Time Zone</label>
            <input value={timeZone} onChange={e => setTimeZone(e.target.value)} placeholder="Asia/Kolkata" className={inp} />
          </div>
          <div>
            <label className={lbl}>Latitude</label>
            <input type="number" step="any" value={latD} onChange={e => setLatD(e.target.value)} placeholder="13.0827" className={inp} />
          </div>
          <div>
            <label className={lbl}>Longitude</label>
            <input type="number" step="any" value={lonD} onChange={e => setLonD(e.target.value)} placeholder="80.2707" className={inp} />
          </div>
          <div>
            <label className={lbl}>Max Capacity / Slot</label>
            <input type="number" value={capacity} onChange={e => setCapacity(e.target.value)} min={0} placeholder="100" className={inp} />
          </div>
          <div>
            <label className={lbl}>Status</label>
            <select value={status} onChange={e => setStatus(e.target.value)} className={inp}>
              <option>ACTIVE</option><option>INACTIVE</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
          <button type="submit" disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition disabled:opacity-50">
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Register Depot'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

// ── Zone Modal ─────────────────────────────────────────────────────────────────
function ZoneModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [zoneId,      setZoneId]      = useState('')
  const [name,        setName]        = useState('')
  const [timeZone,    setTimeZone]    = useState('Asia/Kolkata')
  const [capacity,    setCapacity]    = useState('50')
  const [status,      setStatus]      = useState('ACTIVE')
  const [postalCodes, setPostalCodes] = useState('')
  const [slaTarget,   setSlaTarget]   = useState('24')
  const [saving,      setSaving]      = useState(false)
  const [err,         setErr]         = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setErr('')
    const codes = postalCodes.split(',').map(s => s.trim()).filter(Boolean)
    try {
      await managerService.createZone({
        zoneId, name, timeZone,
        capacityPerSlot: Number(capacity),
        status,
        postalCodesJson: codes.length ? JSON.stringify(codes) : null,
        slaConfigJson:   JSON.stringify({ targetHours: Number(slaTarget) }),
        polygonGeoJson:  null,
      })
      onSaved()
    } catch (ex: unknown) { setErr(getErrorMessage(ex)) }
    finally { setSaving(false) }
  }

  return (
    <ModalShell title="Create Service Zone" sub="Define a geographic delivery zone" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={err} onDismiss={() => setErr('')} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={lbl}>Zone ID <span className="text-red-400">*</span></label>
            <input value={zoneId} onChange={e => setZoneId(e.target.value)} required placeholder="ZONE-SOUTH" className={inp} />
          </div>
          <div>
            <label className={lbl}>Zone Name <span className="text-red-400">*</span></label>
            <input value={name} onChange={e => setName(e.target.value)} required placeholder="Southern Region" className={inp} />
          </div>
          <div>
            <label className={lbl}>Time Zone</label>
            <input value={timeZone} onChange={e => setTimeZone(e.target.value)} placeholder="Asia/Kolkata" className={inp} />
          </div>
          <div>
            <label className={lbl}>Capacity / Slot</label>
            <input type="number" value={capacity} onChange={e => setCapacity(e.target.value)} min={1} className={inp} />
          </div>
          <div>
            <label className={lbl}>SLA Target (hours)</label>
            <input type="number" value={slaTarget} onChange={e => setSlaTarget(e.target.value)} min={1} className={inp} />
          </div>
          <div>
            <label className={lbl}>Status</label>
            <select value={status} onChange={e => setStatus(e.target.value)} className={inp}>
              <option>ACTIVE</option><option>INACTIVE</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className={lbl}>Postal Codes <span className="text-slate-400 font-normal">(comma-separated, optional)</span></label>
            <input value={postalCodes} onChange={e => setPostalCodes(e.target.value)}
              placeholder="600001, 600002, 600003" className={inp} />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
          <button type="submit" disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-indigo-700 hover:bg-indigo-800 text-white rounded-lg transition disabled:opacity-50">
            {saving ? 'Creating…' : 'Create Zone'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

// ── Zone Lookup sub-component ──────────────────────────────────────────────────
function ZoneLookup({ zones, onStatusChange }: { zones: any[]; onStatusChange: () => void }) {
  const [search,       setSearch]       = useState('')
  const [savingStatus, setSavingStatus] = useState<Record<string, boolean>>({})
  const [rowErrs,      setRowErrs]      = useState<Record<string, string>>({})

  const changeStatus = async (zoneId: string, newStatus: string) => {
    setSavingStatus(s => ({ ...s, [zoneId]: true }))
    setRowErrs(e => { const n = { ...e }; delete n[zoneId]; return n })
    try {
      await managerService.updateZoneStatus(zoneId, newStatus)
      onStatusChange()
    } catch (ex: unknown) {
      setRowErrs(e => ({ ...e, [zoneId]: getErrorMessage(ex) }))
    } finally { setSavingStatus(s => ({ ...s, [zoneId]: false })) }
  }

  const q = search.trim().toLowerCase()
  const filtered = q ? zones.filter(z =>
    (z.zoneId ?? '').toLowerCase().includes(q) || (z.name ?? '').toLowerCase().includes(q)
  ) : zones

  const postalPreview = (json: string | null | undefined): string => {
    if (!json) return '—'
    try {
      const arr = JSON.parse(json)
      if (Array.isArray(arr)) return arr.slice(0, 4).join(', ') + (arr.length > 4 ? ` +${arr.length - 4} more` : '')
    } catch { /* ignored */ }
    return json.slice(0, 40)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Filter by Zone ID or name…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-400" />
        </div>
        {search && (
          <button onClick={() => setSearch('')}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-500 text-xs hover:bg-slate-50 transition">Clear</button>
        )}
        <span className="text-slate-400 text-xs ml-auto">{filtered.length} zone{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {filtered.length === 0 ? (
        <div className="py-8 text-center text-slate-400 text-sm">
          {zones.length === 0 ? 'No zones created yet.' : `No zones match "${search}"`}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                {['Zone ID','Name','Status','Time Zone','Cap / Slot','SLA (h)','Postal Codes'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(z => {
                let sla = '—'
                try { const s = JSON.parse(z.slaConfigJson ?? '{}'); sla = String(s.targetHours ?? '—') } catch {}
                return (
                  <tr key={z.zoneId} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-indigo-700 whitespace-nowrap">{z.zoneId}</td>
                    <td className="px-4 py-3 text-slate-800 font-medium">{z.name ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <select
                          value={z.status ?? 'ACTIVE'}
                          disabled={savingStatus[z.zoneId]}
                          onChange={e => changeStatus(z.zoneId, e.target.value)}
                          className={`px-2 py-1 rounded-lg border text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-400 transition ${
                            savingStatus[z.zoneId] ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                          } ${z.status === 'ACTIVE'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-slate-100 border-slate-200 text-slate-500'}`}>
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="INACTIVE">INACTIVE</option>
                        </select>
                        {rowErrs[z.zoneId] && <span className="text-red-500 text-[10px]">{rowErrs[z.zoneId]}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{z.timeZone ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-700 font-medium">{z.capacityPerSlot ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{sla}</td>
                    <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate" title={z.postalCodesJson ?? ''}>
                      {postalPreview(z.postalCodesJson)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── Operations Tab ─────────────────────────────────────────────────────────────
export default function OperationsTab({ depots, zones, onRefresh }: {
  depots: any[]; zones: any[]; onRefresh: () => void
}) {
  const [depotModal,   setDepotModal]   = useState<{ open: boolean; existing?: any }>({ open: false })
  const [zoneModal,    setZoneModal]    = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<any>(null)
  const [deleting,     setDeleting]     = useState(false)

  const activeDepots = depots.filter(d => (d.status ?? '').toUpperCase() === 'ACTIVE').length

  const deleteDepot = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await managerService.deleteDepot(deleteTarget.id ?? deleteTarget.depotId)
      setDeleteTarget(null); onRefresh()
    } finally { setDeleting(false) }
  }

  const addrStr = (j: string | undefined) => {
    try {
      const a = typeof j === 'string' ? JSON.parse(j) : (j ?? {})
      return [a.street, a.city, a.state, a.country].filter(Boolean).join(', ') || '—'
    } catch { return '—' }
  }
  const capStr = (j: string | undefined) => {
    try { const c = typeof j === 'string' ? JSON.parse(j) : (j ?? {}); return c.max > 0 ? `${c.max} / slot` : '—' } catch { return '—' }
  }

  return (
    <div className="space-y-8">
      {depotModal.open && (
        <DepotModal existing={depotModal.existing}
          onClose={() => setDepotModal({ open: false })}
          onSaved={() => { setDepotModal({ open: false }); onRefresh() }} />
      )}
      {zoneModal && (
        <ZoneModal onClose={() => setZoneModal(false)} onSaved={() => { setZoneModal(false); onRefresh() }} />
      )}
      {deleteTarget && (
        <DeleteConfirm
          label={deleteTarget.name}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={deleteDepot}
          deleting={deleting}
        />
      )}

      {/* Depot section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold">Depot Registry</h2>
            <p className="text-slate-400 text-xs mt-0.5">{depots.length} hub{depots.length !== 1 ? 's' : ''} · {activeDepots} active</p>
          </div>
          <button onClick={() => setDepotModal({ open: true })}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add Depot
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {depots.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-sm">No depots registered yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['ID','Name','Address','Time Zone','Capacity','Status','Actions'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {depots.map(d => {
                    const did = d.id ?? d.depotId
                    return (
                      <tr key={did} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-bold text-blue-700">{did}</td>
                        <td className="px-4 py-3 text-slate-800 font-medium">{d.name}</td>
                        <td className="px-4 py-3 text-slate-500 max-w-[220px] truncate">{addrStr(d.addressJson)}</td>
                        <td className="px-4 py-3 text-slate-600">{d.timeZone ?? '—'}</td>
                        <td className="px-4 py-3 text-slate-700 font-medium">{capStr(d.capacityJson)}</td>
                        <td className="px-4 py-3">
                          <StatusPill
                            status={(d.status ?? '').toLowerCase() === 'active' ? 'active' : 'inactive'}
                            label={d.status ?? '—'}
                          />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => setDepotModal({ open: true, existing: d })}
                              className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition">Edit</button>
                            <button onClick={() => setDeleteTarget(d)}
                              className="text-xs px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition">Delete</button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Zones section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold">Service Zones</h2>
            <p className="text-slate-400 text-xs mt-0.5">Geographic delivery coverage — manage status and capacity</p>
          </div>
          <button onClick={() => setZoneModal(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-medium transition">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Create Zone
          </button>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <ZoneLookup zones={zones} onStatusChange={onRefresh} />
        </div>
      </section>
    </div>
  )
}
