import { useState } from 'react'
import SectionLocked, { is403 } from '../../../components/SectionLocked'
import { reportingService } from '../../../api/services/reportingService'

export default function AnalyticsSection({ analytics, sectErrs, canExportPdf }: {
  analytics: any
  sectErrs: Record<string, any>
  canExportPdf: boolean
}) {
  const [analyticsDownloading, setAnalyticsDownloading] = useState(false)
  const [analyticsDlError,     setAnalyticsDlError]     = useState('')

  const downloadAnalyticsPdf = async () => {
    setAnalyticsDownloading(true); setAnalyticsDlError('')
    try {
      const res = await reportingService.exportAnalyticsPdf()
      const byteLength = res.data?.byteLength ?? res.data?.length ?? 0
      if (byteLength < 100) {
        setAnalyticsDlError('Reporting service returned an empty PDF.')
        return
      }
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `manifest-analytics-${new Date().toISOString().slice(0, 10)}.pdf`; a.click()
      URL.revokeObjectURL(url)
    } catch (err: any) {
      const status = err.response?.status
      setAnalyticsDlError(status === 404
        ? 'Analytics PDF endpoint not found (404).'
        : status ? `Gateway returned HTTP ${status}.` : 'Network error.')
    } finally { setAnalyticsDownloading(false) }
  }

  if (sectErrs.analytics && is403(sectErrs.analytics)) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <SectionLocked label="Analytics summary not available for your role" />
      </div>
    )
  }

  if (!analytics) return null

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Section header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-slate-800 font-semibold text-sm">Manifest Analytics</h3>
          <p className="text-slate-400 text-xs mt-0.5">System-wide manifest performance summary</p>
        </div>
        {canExportPdf && (
          <div className="flex flex-col items-end gap-1 shrink-0">
            <button onClick={downloadAnalyticsPdf} disabled={analyticsDownloading}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white text-xs font-medium transition disabled:opacity-60">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
              {analyticsDownloading ? 'Exporting…' : 'Export Analytics PDF'}
            </button>
            {analyticsDlError && <p className="text-red-500 text-xs max-w-xs text-right">{analyticsDlError}</p>}
          </div>
        )}
      </div>

      {/* Summary KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-slate-100 border-b border-slate-100">
        {[
          { label: 'Total Manifests',     value: analytics.totalManifests     ?? 0 },
          { label: 'Completed',           value: analytics.completedManifests ?? 0 },
          { label: 'Success Rate',        value: analytics.successRate != null ? `${Number(analytics.successRate).toFixed(1)}%` : '—' },
          { label: 'Total Distance (km)', value: analytics.totalDistanceCovered != null ? Number(analytics.totalDistanceCovered).toFixed(0) : '—' },
        ].map(k => (
          <div key={k.label} className="px-6 py-5">
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{k.label}</p>
            <p className="text-slate-900 text-3xl font-bold mt-1">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Status breakdown */}
      <div className="p-6">
        <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide mb-3">By Status</p>
        {analytics.manifestsByStatus && Object.keys(analytics.manifestsByStatus).length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Object.entries(analytics.manifestsByStatus).map(([status, count]) => {
              const display = count != null && typeof count === 'object'
                ? ((count as any).value ?? (count as any).count ?? JSON.stringify(count))
                : (count ?? 0)
              const s = status.toUpperCase()
              const pill = s === 'COMPLETED'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : s === 'CANCELLED'
                ? 'bg-red-50 border-red-200 text-red-700'
                : s.includes('TRANSIT') || s === 'STARTED'
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-slate-50 border-slate-200 text-slate-700'
              return (
                <div key={status} className={`border rounded-xl p-4 text-center ${pill}`}>
                  <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{status.replace(/_/g, ' ')}</p>
                  <p className="text-2xl font-bold mt-1">{String(display)}</p>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-slate-400 text-sm">No status breakdown available yet.</p>
        )}
      </div>
    </div>
  )
}
