import { useState, useEffect, useCallback } from 'react'
import { reportingService } from '../../../api/services/reportingService'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── CreateReportModal ─────────────────────────────────────────────────────────
function CreateReportModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form,   setForm]   = useState({ title: '', type: '', periodStart: '', periodEnd: '', dataJson: '{}' })
  const [saving, setSaving] = useState(false)
  const [err,    setErr]    = useState('')
  const f = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))
  const inp = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-teal-500'

  const handleSave = async () => {
    if (!form.title || !form.type) { setErr('Title and type are required.'); return }
    setErr(''); setSaving(true)
    try {
      await reportingService.createReport({
        title:       form.title,
        type:        form.type,
        periodStart: form.periodStart ? `${form.periodStart}T00:00:00` : undefined,
        periodEnd:   form.periodEnd   ? `${form.periodEnd}T23:59:59`   : undefined,
        dataJson:    form.dataJson,
        generatedAt: new Date().toISOString(),
      })
      onSaved(); onClose()
    } catch (e: unknown) { setErr(getErrorMessage(e)) }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-slate-800 font-semibold text-sm">Create Report</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <ErrorBanner message={err} onDismiss={() => setErr('')} />
          <div>
            <label className="text-slate-500 text-xs font-medium block mb-1.5">Title *</label>
            <input value={form.title} onChange={e => f('title', e.target.value)} placeholder="e.g. Monthly KPI Summary" className={inp} />
          </div>
          <div>
            <label className="text-slate-500 text-xs font-medium block mb-1.5">Type *</label>
            <select value={form.type} onChange={e => f('type', e.target.value)} className={inp}>
              <option value="">— Select type —</option>
              {['KPI_SUMMARY', 'DRIVER_PERFORMANCE', 'ANALYTICS', 'AUDIT', 'CUSTOM'].map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Period Start</label>
              <input type="date" value={form.periodStart} onChange={e => f('periodStart', e.target.value)} className={inp} />
            </div>
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Period End</label>
              <input type="date" value={form.periodEnd} onChange={e => f('periodEnd', e.target.value)} className={inp} />
            </div>
          </div>
          <div>
            <label className="text-slate-500 text-xs font-medium block mb-1.5">Data JSON</label>
            <textarea value={form.dataJson} onChange={e => f('dataJson', e.target.value)} rows={3}
              className={`${inp} font-mono text-xs resize-none`} placeholder='{"key":"value"}' />
          </div>
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition disabled:opacity-60">
            {saving ? 'Saving…' : 'Create Report'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── CreateAuditModal ──────────────────────────────────────────────────────────
function CreateAuditModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form,   setForm]   = useState({ periodStart: '', periodEnd: '', contentsJson: '{}', packageUri: '' })
  const [saving, setSaving] = useState(false)
  const [err,    setErr]    = useState('')
  const f = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))
  const inp = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-teal-500'

  const handleSave = async () => {
    if (!form.periodStart || !form.periodEnd) { setErr('Period is required.'); return }
    setErr(''); setSaving(true)
    try {
      await reportingService.createAuditPackage({
        periodStart:  `${form.periodStart}T00:00:00`,
        periodEnd:    `${form.periodEnd}T23:59:59`,
        contentsJson: form.contentsJson,
        packageUri:   form.packageUri,
        generatedAt:  new Date().toISOString(),
      })
      onSaved(); onClose()
    } catch (e: unknown) { setErr(getErrorMessage(e)) }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-slate-800 font-semibold text-sm">Create Audit Package</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <ErrorBanner message={err} onDismiss={() => setErr('')} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Period Start *</label>
              <input type="date" value={form.periodStart} onChange={e => f('periodStart', e.target.value)} className={inp} />
            </div>
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Period End *</label>
              <input type="date" value={form.periodEnd} onChange={e => f('periodEnd', e.target.value)} className={inp} />
            </div>
          </div>
          <div>
            <label className="text-slate-500 text-xs font-medium block mb-1.5">Contents JSON</label>
            <textarea value={form.contentsJson} onChange={e => f('contentsJson', e.target.value)} rows={3}
              className={`${inp} font-mono text-xs resize-none`} placeholder='{"settlements": [...]}' />
          </div>
          <div>
            <label className="text-slate-500 text-xs font-medium block mb-1.5">Package URI</label>
            <input value={form.packageUri} onChange={e => f('packageUri', e.target.value)} placeholder="s3://bucket/audit-2025-01.zip" className={inp} />
          </div>
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition disabled:opacity-60">
            {saving ? 'Saving…' : 'Create Package'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── ReportsTab ────────────────────────────────────────────────────────────────
export default function ReportsTab() {
  const [summary,          setSummary]          = useState<any>(null)
  const [reports,          setReports]          = useState<any[]>([])
  const [audits,           setAudits]           = useState<any[]>([])
  const [loading,          setLoading]          = useState(true)
  const [exporting,        setExporting]        = useState<Record<string, boolean>>({})
  const [showCreateReport, setShowCreateReport] = useState(false)
  const [showCreateAudit,  setShowCreateAudit]  = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [sumRes, repRes, audRes] = await Promise.allSettled([
      reportingService.getDynamicSummary(),
      reportingService.getAllReports(),
      reportingService.getAllAuditPackages(),
    ])
    if (sumRes.status === 'fulfilled') setSummary(sumRes.value.data)
    if (repRes.status === 'fulfilled') setReports(repRes.value.data ?? [])
    if (audRes.status === 'fulfilled') setAudits(audRes.value.data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const exportPdf = async (key: string, fn: () => Promise<any>, filename: string) => {
    setExporting(e => ({ ...e, [key]: true }))
    try {
      const res  = await fn()
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a'); a.href = url; a.download = filename; a.click()
      URL.revokeObjectURL(url)
    } catch {}
    finally { setExporting(e => ({ ...e, [key]: false })) }
  }

  return (
    <div className="space-y-6">
      {/* Live analytics summary */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">Live Analytics Summary</h2>
            <p className="text-slate-400 text-xs mt-0.5">Real-time data from the reporting service</p>
          </div>
          <button onClick={load} className="text-teal-600 text-xs font-medium hover:underline">Refresh</button>
        </div>
        {loading ? (
          <div className="flex items-center gap-2 text-slate-400 text-xs">
            <div className="w-4 h-4 rounded-full border-2 border-slate-200 border-t-teal-500 animate-spin" /> Loading…
          </div>
        ) : summary ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Manifests',  value: summary.totalManifests    ?? '—',                                                                         dot: 'bg-slate-500' },
              { label: 'Completed',        value: summary.completedManifests ?? '—',                                                                         dot: 'bg-emerald-500' },
              { label: 'Success Rate',     value: summary.successRate != null ? `${Number(summary.successRate).toFixed(1)}%` : '—',                          dot: 'bg-teal-500' },
              { label: 'Distance Covered', value: summary.totalDistanceCovered != null ? `${Number(summary.totalDistanceCovered).toFixed(1)} km` : '—',      dot: 'bg-blue-500' },
            ].map(k => (
              <div key={k.label} className="bg-slate-50 rounded-lg p-4 border border-slate-100">
                <div className={`w-1.5 h-1.5 rounded-full ${k.dot} mb-1`} />
                <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{k.label}</p>
                <p className="text-xl font-bold text-slate-900 mt-1">{k.value}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-400 text-xs">Analytics unavailable.</p>
        )}
      </div>

      {/* PDF export panel */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-slate-800 font-semibold text-sm mb-1">PDF Exports</h2>
        <p className="text-slate-400 text-xs mb-4">Generate and download PDF reports from the reporting service.</p>
        <div className="flex flex-wrap gap-3">
          {[
            { key: 'kpi',       label: 'KPI Summary PDF',  fn: () => reportingService.exportKpiPdf(),       file: `kpi-summary-${new Date().toISOString().slice(0, 10)}.pdf` },
            { key: 'analytics', label: 'Analytics PDF',    fn: () => reportingService.exportAnalyticsPdf(), file: `analytics-${new Date().toISOString().slice(0, 10)}.pdf` },
          ].map(e => (
            <button key={e.key} onClick={() => exportPdf(e.key, e.fn, e.file)} disabled={!!exporting[e.key]}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition disabled:opacity-60">
              {exporting[e.key] ? (
                <><div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> Exporting…</>
              ) : (
                <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg> {e.label}</>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Reports list */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">Reports</h2>
            <p className="text-slate-400 text-xs mt-0.5">{reports.length} records</p>
          </div>
          <button onClick={() => setShowCreateReport(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition">
            + Create Report
          </button>
        </div>
        {reports.length === 0 ? (
          <p className="px-6 py-8 text-slate-400 text-xs text-center">No reports found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  {['ID', 'Title', 'Type', 'Period Start', 'Period End', 'Generated At'].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((r: any) => (
                  <tr key={r.reportId ?? r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 font-mono text-xs text-teal-700 font-semibold">{r.reportId ?? r.id}</td>
                    <td className="px-5 py-3 text-slate-800 font-medium">{r.title ?? '—'}</td>
                    <td className="px-5 py-3">
                      <span className="text-xs px-2 py-0.5 rounded-full border border-teal-200 bg-teal-50 text-teal-700 font-medium">{r.type ?? '—'}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-500 text-xs">{r.periodStart ? new Date(r.periodStart).toLocaleDateString() : '—'}</td>
                    <td className="px-5 py-3 text-slate-500 text-xs">{r.periodEnd   ? new Date(r.periodEnd).toLocaleDateString()   : '—'}</td>
                    <td className="px-5 py-3 text-slate-400 text-xs whitespace-nowrap">{r.generatedAt ? new Date(r.generatedAt).toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Audit packages */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">Audit Packages</h2>
            <p className="text-slate-400 text-xs mt-0.5">{audits.length} packages</p>
          </div>
          <button onClick={() => setShowCreateAudit(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition">
            + New Audit Package
          </button>
        </div>
        {audits.length === 0 ? (
          <p className="px-6 py-8 text-slate-400 text-xs text-center">No audit packages found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  {['ID', 'Period Start', 'Period End', 'Package URI', 'Generated At'].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audits.map((a: any) => (
                  <tr key={a.packageId ?? a.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 font-mono text-xs text-teal-700 font-semibold">{a.packageId ?? a.id}</td>
                    <td className="px-5 py-3 text-slate-500 text-xs">{a.periodStart ? new Date(a.periodStart).toLocaleDateString() : '—'}</td>
                    <td className="px-5 py-3 text-slate-500 text-xs">{a.periodEnd   ? new Date(a.periodEnd).toLocaleDateString()   : '—'}</td>
                    <td className="px-5 py-3 text-teal-700 text-xs font-mono truncate max-w-xs">{a.packageUri ?? '—'}</td>
                    <td className="px-5 py-3 text-slate-400 text-xs whitespace-nowrap">{a.generatedAt ? new Date(a.generatedAt).toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreateReport && <CreateReportModal onClose={() => setShowCreateReport(false)} onSaved={load} />}
      {showCreateAudit  && <CreateAuditModal  onClose={() => setShowCreateAudit(false)}  onSaved={load} />}
    </div>
  )
}
