import { useState, useEffect, useCallback } from 'react'
import { reportingService } from '../../../api/services/reportingService'
import { inp, lbl, ModalShell } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── KPI Tracker Modal ──────────────────────────────────────────────────────────
function KpiTrackerModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name,            setName]            = useState('')
  const [definition,      setDefinition]      = useState('')
  const [target,          setTarget]          = useState('')
  const [currentValue,    setCurrentValue]    = useState('')
  const [reportingPeriod, setReportingPeriod] = useState('MONTHLY')
  const [saving,          setSaving]          = useState(false)
  const [err,             setErr]             = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      await reportingService.createKpi({
        name,
        definition,
        target:         target       ? Number(target)       : undefined,
        currentValue:   currentValue ? Number(currentValue) : undefined,
        reportingPeriod,
      })
      onSaved()
    } catch (ex: unknown) { setErr(getErrorMessage(ex)) }
    finally { setSaving(false) }
  }

  return (
    <ModalShell title="Create KPI" sub="Define a tracked performance indicator" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={err} onDismiss={() => setErr('')} />
        <div>
          <label className={lbl}>KPI Name <span className="text-red-400">*</span></label>
          <input value={name} onChange={e => setName(e.target.value)} required placeholder="e.g. On-Time Delivery Rate" className={inp} />
        </div>
        <div>
          <label className={lbl}>Definition</label>
          <textarea value={definition} onChange={e => setDefinition(e.target.value)} rows={2}
            placeholder="Percentage of deliveries completed within the SLA window…" className={inp} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={lbl}>Target Value</label>
            <input type="number" step="any" value={target} onChange={e => setTarget(e.target.value)} placeholder="95" className={inp} />
          </div>
          <div>
            <label className={lbl}>Current Value</label>
            <input type="number" step="any" value={currentValue} onChange={e => setCurrentValue(e.target.value)} placeholder="88" className={inp} />
          </div>
          <div>
            <label className={lbl}>Period</label>
            <select value={reportingPeriod} onChange={e => setReportingPeriod(e.target.value)} className={inp}>
              {['DAILY','WEEKLY','MONTHLY','QUARTERLY','YEARLY'].map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
          <button type="submit" disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition disabled:opacity-50">
            {saving ? 'Creating…' : 'Create KPI'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

// ── KPI definition cleaner ─────────────────────────────────────────────────────
// Strips _src:FIELD_NAME__ tokens stored by the reporting service KPIs.
// Converts e.g. "_src:SUCCESS_RATE__" or "__src:TOTAL_MANIFESTS__" → human label.
const cleanDefinition = (def: string | null | undefined): string => {
  if (def == null || String(def).trim() === '') return '—'
  const s = String(def).trim()
  // Strip any number of leading underscores + literal "src:" prefix
  const withoutPrefix = s.replace(/^_+src:/i, '')
  if (withoutPrefix !== s) {
    // Was an _src: token — strip trailing underscores, then humanise
    return withoutPrefix
      .replace(/_+$/g, '')   // trailing underscores
      .replace(/_+/g, ' ')   // internal underscores → spaces
      .trim()
      .toLowerCase()
      .replace(/\b\w/g, c => c.toUpperCase())
  }
  return s
}

// ── Analytics Tab (self-contained) ────────────────────────────────────────────
export default function AnalyticsTab() {
  const [summary,    setSummary]    = useState<any>(null)
  const [kpis,       setKpis]       = useState<any[]>([])
  const [loading,    setLoading]    = useState(true)
  const [kpiModal,   setKpiModal]   = useState(false)
  const [exporting,  setExporting]  = useState<string | null>(null)

  const loadAnalytics = useCallback(async () => {
    setLoading(true)
    const [sumRes, kpiRes] = await Promise.allSettled([
      reportingService.getDynamicSummary(),
      reportingService.getAllKpis(),
    ])
    setSummary(sumRes.status === 'fulfilled' ? sumRes.value.data : null)
    setKpis(kpiRes.status === 'fulfilled' ? (Array.isArray(kpiRes.value.data) ? kpiRes.value.data : []) : [])
    setLoading(false)
  }, [])

  useEffect(() => { loadAnalytics() }, [loadAnalytics])

  const exportPdf = async (type: 'kpi' | 'analytics') => {
    setExporting(type)
    try {
      const res = type === 'kpi'
        ? await reportingService.exportKpiPdf()
        : await reportingService.exportAnalyticsPdf()
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a'); a.href = url
      a.download = type === 'kpi' ? 'kpi-summary.pdf' : 'analytics.pdf'
      a.click(); URL.revokeObjectURL(url)
    } catch { /* ignore export errors silently — backend may not have data */ }
    finally { setExporting(null) }
  }

  if (loading) return (
    <div className="flex items-center gap-2 justify-center py-16">
      <div className="w-5 h-5 border-2 border-slate-300 border-t-blue-500 rounded-full animate-spin" />
      <span className="text-slate-500 text-sm">Loading analytics…</span>
    </div>
  )

  return (
    <div className="space-y-6">
      {kpiModal && (
        <KpiTrackerModal onClose={() => setKpiModal(false)} onSaved={() => { setKpiModal(false); loadAnalytics() }} />
      )}

      {/* Dynamic Summary */}
      {summary && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-slate-800 font-semibold">Operations Summary</h2>
              <p className="text-slate-400 text-xs mt-0.5">Live aggregate from the reporting service</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => exportPdf('analytics')} disabled={exporting === 'analytics'}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs hover:bg-slate-50 transition disabled:opacity-50">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                {exporting === 'analytics' ? 'Exporting…' : 'Export Analytics PDF'}
              </button>
              <button onClick={() => exportPdf('kpi')} disabled={exporting === 'kpi'}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs hover:bg-slate-50 transition disabled:opacity-50">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                {exporting === 'kpi' ? 'Exporting…' : 'Export KPI PDF'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Total Manifests',    value: summary.totalManifests    ?? '—', color: 'text-slate-800'   },
              { label: 'Completed',          value: summary.completedManifests ?? '—', color: 'text-emerald-600' },
              { label: 'Success Rate',       value: summary.successRate != null ? `${Number(summary.successRate).toFixed(1)}%` : '—', color: 'text-blue-600' },
              { label: 'Distance Covered',   value: summary.totalDistanceCovered != null ? `${summary.totalDistanceCovered.toFixed(0)} km` : '—', color: 'text-violet-600' },
            ].map(k => (
              <div key={k.label} className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide">{k.label}</p>
                <p className={`text-2xl font-bold mt-1 ${k.color}`}>{k.value}</p>
              </div>
            ))}
          </div>

          {/* Manifest status breakdown */}
          {summary.manifestsByStatus && Object.keys(summary.manifestsByStatus).length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-600 mb-3">Manifests by Status</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(summary.manifestsByStatus).map(([status, count]) => (
                  <span key={status} className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                    {status}: <span className="font-bold">{String(count)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* KPI Tracker */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">KPI Tracker</h2>
            <p className="text-slate-400 text-xs mt-0.5">{kpis.length} tracked indicator{kpis.length !== 1 ? 's' : ''}</p>
          </div>
          <button onClick={() => setKpiModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New KPI
          </button>
        </div>

        {kpis.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">No KPIs defined yet. Create the first one above.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['ID','Name','Period','Target','Current','Progress','Definition'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {kpis.map(k => {
                  const kid     = k.kpiId ?? k.id
                  const target  = k.target  != null ? Number(k.target)       : null
                  const current = k.currentValue != null ? Number(k.currentValue) : null
                  const pct     = (target && current != null) ? Math.min(100, Math.round((current / target) * 100)) : null
                  const barCls  = pct == null ? '' : pct >= 90 ? 'bg-emerald-500' : pct >= 60 ? 'bg-blue-500' : 'bg-amber-500'
                  return (
                    <tr key={kid} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-slate-400">{kid}</td>
                      <td className="px-4 py-3 text-slate-800 font-medium whitespace-nowrap">{k.name ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{k.reportingPeriod ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-700 font-semibold">{target ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-700 font-semibold">{current ?? '—'}</td>
                      <td className="px-4 py-3 min-w-[100px]">
                        {pct != null ? (
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className={`h-full ${barCls} rounded-full`} style={{ width: `${pct}%` }} />
                            </div>
                            <span className={`font-semibold ${barCls.replace('bg-', 'text-')}`}>{pct}%</span>
                          </div>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate" title={cleanDefinition(k.definition)}>
                        {cleanDefinition(k.definition)}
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
