import { useState, useEffect } from 'react'
import { reportingService } from '../../../api/services/reportingService'
import { getErrorMessage } from '../../../utils/errorMessage'
import ErrorBanner from '../../../components/ErrorBanner'

// ── Shared helpers ─────────────────────────────────────────────────────────────
export const inp = 'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
export const lbl = 'block text-xs font-semibold text-slate-600 mb-1'

// ── Live metric sources ────────────────────────────────────────────────────────
// Analytics DTO: { totalManifests, completedManifests, successRate, totalDistanceCovered }
export const METRIC_SOURCES: Record<string, { label: string; unit: string; compute: (a: any) => number }> = {
  SUCCESS_RATE:        { label: 'On-Time Delivery Rate (%)',   unit: '%',  compute: a => Math.round((a?.successRate ?? 0) * 10) / 10 },
  TOTAL_MANIFESTS:     { label: 'Total Manifests',             unit: '',   compute: a => a?.totalManifests     ?? 0 },
  COMPLETED_MANIFESTS: { label: 'Completed Manifests',         unit: '',   compute: a => a?.completedManifests ?? 0 },
  TOTAL_DISTANCE:      { label: 'Total Distance Covered (km)', unit: ' km', compute: a => Math.round(a?.totalDistanceCovered ?? 0) },
}

// ── Definition encoding helpers ────────────────────────────────────────────────
// Stores the chosen live-metric key as a prefix: __src:KEY__ in the definition field.
const SRC_RE = /^__src:([A-Z_]+)__/

export const parseSrcKey = (def: string | null | undefined): string | null => {
  const m = (def ?? '').match(SRC_RE)
  return m ? m[1] : null
}

export const encodeSrcDef = (key: string, originalDef: string): string =>
  `__src:${key}__${originalDef}`

export const cleanDef = (def: string | null | undefined): string => {
  if (!def) return ''
  return def.replace(SRC_RE, '').trim()
}

// ── KPI bar color helpers ──────────────────────────────────────────────────────
export const barColor = (value: number, target: number | undefined): string => {
  if (!target) return 'bg-blue-500'
  const pct = (value / target) * 100
  if (pct >= 95) return 'bg-emerald-500'
  if (pct >= 80) return 'bg-amber-400'
  return 'bg-red-500'
}

export const valueColor = (value: number, target: number | undefined): string => {
  if (!target) return 'text-blue-600'
  const pct = (value / target) * 100
  if (pct >= 95) return 'text-emerald-600'
  if (pct >= 80) return 'text-amber-600'
  return 'text-red-600'
}

// ── Key-value builder for contentsJson ────────────────────────────────────────
export interface KVPair { key: string; value: string }

export function KVBuilder({ pairs, onChange }: { pairs: KVPair[]; onChange: (p: KVPair[]) => void }) {
  const add = () => onChange([...pairs, { key: '', value: '' }])
  const remove = (i: number) => onChange(pairs.filter((_, idx) => idx !== i))
  const update = (i: number, field: 'key' | 'value', val: string) =>
    onChange(pairs.map((p, idx) => idx === i ? { ...p, [field]: val } : p))
  return (
    <div className="space-y-2">
      {pairs.map((p, i) => (
        <div key={i} className="flex gap-2 items-center">
          <input value={p.key} onChange={e => update(i, 'key', e.target.value)}
            placeholder="Key" className={`${inp} flex-1`} />
          <input value={p.value} onChange={e => update(i, 'value', e.target.value)}
            placeholder="Value" className={`${inp} flex-1`} />
          <button onClick={() => remove(i)} className="text-red-400 hover:text-red-600 text-lg leading-none shrink-0">×</button>
        </div>
      ))}
      <button onClick={add} className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1">
        <span className="text-base leading-none">+</span> Add row
      </button>
    </div>
  )
}

export function kvToJson(pairs: KVPair[]): string {
  const obj: Record<string, string> = {}
  pairs.filter(p => p.key.trim()).forEach(p => { obj[p.key.trim()] = p.value })
  return JSON.stringify(obj)
}

export function jsonToKV(json: string | null | undefined): KVPair[] {
  if (!json) return []
  try {
    const obj = JSON.parse(json)
    if (typeof obj !== 'object' || Array.isArray(obj)) return [{ key: 'raw', value: json }]
    return Object.entries(obj).map(([key, value]) => ({ key, value: String(value) }))
  } catch { return [] }
}

// ── KPI Create Modal ───────────────────────────────────────────────────────────
export function KpiCreateModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: '', definition: '', currentValue: '', target: '', reportingPeriod: '' })
  const [metricSrc,   setMetricSrc]   = useState('MANUAL')       // 'MANUAL' | METRIC_SOURCES key
  const [analytics,   setAnalytics]   = useState<any>(null)
  const [submitting,  setSubmitting]  = useState(false)
  const [err,         setErr]         = useState('')
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  // Fetch live analytics so we can show a preview of the computed value
  useEffect(() => {
    reportingService.getDynamicSummary()
      .then(r => setAnalytics(r.data ?? null))
      .catch(() => {})
  }, [])

  const isLive = metricSrc !== 'MANUAL'
  const liveVal = isLive && analytics
    ? METRIC_SOURCES[metricSrc]?.compute(analytics)
    : null

  const handleSubmit = async () => {
    if (!form.name.trim()) { setErr('KPI name is required.'); return }
    setSubmitting(true); setErr('')
    try {
      // For live sources: encode the metric key into definition + use computed value
      const computedValue  = isLive ? (analytics ? METRIC_SOURCES[metricSrc]?.compute(analytics) : null) : (form.currentValue ? parseFloat(form.currentValue) : null)
      const encodedDef     = isLive ? encodeSrcDef(metricSrc, form.definition.trim()) : (form.definition.trim() || null)

      await reportingService.createKpi({
        name:            form.name.trim(),
        definition:      encodedDef,
        currentValue:    computedValue ?? null,
        target:          form.target ? parseFloat(form.target) : null,
        reportingPeriod: form.reportingPeriod.trim() || null,
      })
      onSaved(); onClose()
    } catch (e: unknown) {
      setErr(getErrorMessage(e))
    } finally { setSubmitting(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-blue-700 rounded-t-2xl">
          <div>
            <h3 className="font-semibold text-white text-sm">Create New KPI</h3>
            <p className="text-blue-200 text-xs mt-0.5">Adds a tracked metric that appears in the KPI PDF report</p>
          </div>
          <button onClick={onClose} className="text-blue-200 hover:text-white transition">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <ErrorBanner message={err} onDismiss={() => setErr('')} />

          <div>
            <label className={lbl}>KPI Name <span className="text-red-400">*</span></label>
            <input value={form.name} onChange={e => set('name', e.target.value)}
              className={inp} placeholder="e.g. On-Time Delivery Rate" />
          </div>

          {/* ── Metric Source ── */}
          <div>
            <label className={lbl}>
              Current Value Source
              <span className="text-slate-400 font-normal ml-1">— how is this KPI's value calculated?</span>
            </label>
            <select value={metricSrc} onChange={e => setMetricSrc(e.target.value)} className={inp}>
              <option value="MANUAL">Manual (I will enter the value)</option>
              {Object.entries(METRIC_SOURCES).map(([key, src]) => (
                <option key={key} value={key}>{src.label}</option>
              ))}
            </select>
          </div>

          {/* Live preview OR manual input */}
          {isLive ? (
            <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
              <div className="flex-1 min-w-0">
                <p className="text-emerald-700 text-xs font-semibold">Auto-calculated from live analytics</p>
                <p className="text-emerald-600 text-xs mt-0.5">
                  {analytics
                    ? <>Current value: <strong>{liveVal}{METRIC_SOURCES[metricSrc]?.unit}</strong> — refreshed every page load</>
                    : 'Fetching live data…'}
                </p>
              </div>
            </div>
          ) : (
            <div>
              <label className={lbl}>Current Value</label>
              <input type="number" value={form.currentValue} onChange={e => set('currentValue', e.target.value)}
                className={inp} placeholder="e.g. 94.5" />
            </div>
          )}

          <div>
            <label className={lbl}>Definition <span className="text-slate-400 font-normal">(optional description)</span></label>
            <input value={form.definition} onChange={e => set('definition', e.target.value)}
              className={inp} placeholder="e.g. % of deliveries arriving before ETA" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Target <span className="text-red-400">*</span></label>
              <input type="number" value={form.target} onChange={e => set('target', e.target.value)}
                className={inp} placeholder="e.g. 98" />
            </div>
            <div>
              <label className={lbl}>Reporting Period</label>
              <input value={form.reportingPeriod} onChange={e => set('reportingPeriod', e.target.value)}
                className={inp} placeholder="e.g. Q2 2026" />
            </div>
          </div>
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-slate-100">
          <button onClick={onClose}
            className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={submitting}
            className="flex-1 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition disabled:opacity-50">
            {submitting ? 'Creating…' : 'Create KPI'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Audit Package Modal ────────────────────────────────────────────────────────
interface AuditPackageForm {
  periodStart: string; periodEnd: string; packageUri: string; contents: KVPair[]
}

export function AuditPackageModal({ pkg, onClose, onSaved }: {
  pkg: any | null; onClose: () => void; onSaved: () => void
}) {
  const editing = !!pkg
  const [form, setForm] = useState<AuditPackageForm>({
    periodStart: pkg?.periodStart ? new Date(pkg.periodStart).toISOString().slice(0, 16) : '',
    periodEnd:   pkg?.periodEnd   ? new Date(pkg.periodEnd).toISOString().slice(0, 16)   : '',
    packageUri:  pkg?.packageUri  ?? '',
    contents:    jsonToKV(pkg?.contentsJson),
  })
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState('')
  const set = (k: keyof AuditPackageForm, v: any) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    if (!form.periodStart || !form.periodEnd) return setErr('Period start and end are required.')
    setSubmitting(true); setErr('')
    try {
      const body = {
        periodStart:  new Date(form.periodStart).toISOString(),
        periodEnd:    new Date(form.periodEnd).toISOString(),
        packageUri:   form.packageUri.trim() || null,
        contentsJson: kvToJson(form.contents),
        generatedAt:  new Date().toISOString(),
      }
      await reportingService.createAuditPackage(body)
      onSaved(); onClose()
    } catch (e: unknown) { setErr(getErrorMessage(e)) }
    finally { setSubmitting(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-teal-700 rounded-t-2xl">
          <div>
            <h3 className="font-semibold text-white text-sm">{editing ? 'Audit Package' : 'Create Audit Package'}</h3>
            <p className="text-teal-200 text-xs mt-0.5">Compliance &amp; regulatory period bundle</p>
          </div>
          <button onClick={onClose} className="text-teal-200 hover:text-white transition">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-4">
          <ErrorBanner message={err} onDismiss={() => setErr('')} />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Period Start <span className="text-red-400">*</span></label>
              <input type="datetime-local" value={form.periodStart}
                onChange={e => set('periodStart', e.target.value)}
                disabled={editing} className={inp} />
            </div>
            <div>
              <label className={lbl}>Period End <span className="text-red-400">*</span></label>
              <input type="datetime-local" value={form.periodEnd}
                onChange={e => set('periodEnd', e.target.value)}
                disabled={editing} className={inp} />
            </div>
          </div>

          <div>
            <label className={lbl}>Package URI <span className="text-slate-400 font-normal">(optional — link to stored archive)</span></label>
            <input value={form.packageUri} onChange={e => set('packageUri', e.target.value)}
              disabled={editing} placeholder="https://storage.example.com/audit/..." className={inp} />
          </div>

          <div>
            <label className={lbl}>
              Contents
              <span className="text-slate-400 font-normal ml-1">(stored as contentsJson — key-value metadata)</span>
            </label>
            {editing ? (
              <div className="bg-slate-50 rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono text-slate-600 break-all">
                {pkg?.contentsJson || '{}'}
              </div>
            ) : (
              <KVBuilder pairs={form.contents} onChange={v => set('contents', v)} />
            )}
            {!editing && form.contents.some(p => p.key.trim()) && (
              <p className="text-slate-400 text-[10px] mt-1 font-mono">
                {kvToJson(form.contents)}
              </p>
            )}
          </div>

          {!editing && (
            <p className="text-slate-400 text-xs bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
              <strong>Generated At</strong> will be set automatically to the current timestamp on submission.
            </p>
          )}
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-slate-100">
          <button onClick={onClose}
            className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
            {editing ? 'Close' : 'Cancel'}
          </button>
          {!editing && (
            <button onClick={handleSubmit} disabled={submitting}
              className="flex-1 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition disabled:opacity-50">
              {submitting ? 'Creating…' : 'Create Package'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Delete confirm ─────────────────────────────────────────────────────────────
export function DeleteConfirm({ label, onClose, onConfirm }: {
  label: string; onClose: () => void; onConfirm: () => Promise<void>
}) {
  const [working, setWorking] = useState(false)
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <h3 className="font-semibold text-slate-800">Confirm Delete</h3>
        <p className="text-sm text-slate-600">Delete <span className="font-mono font-semibold text-red-600">{label}</span>? This cannot be undone.</p>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
          <button disabled={working}
            onClick={async () => { setWorking(true); await onConfirm() }}
            className="px-5 py-2 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg transition disabled:opacity-50">
            {working ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}
