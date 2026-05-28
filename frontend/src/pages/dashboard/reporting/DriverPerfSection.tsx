import { useState } from 'react'
import { reportingService } from '../../../api/services/reportingService'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

export default function DriverPerfSection() {
  const [driverIdInput,     setDriverIdInput]     = useState('')
  const [driverPerf,        setDriverPerf]        = useState<any>(null)
  const [driverPerfLoading, setDriverPerfLoading] = useState(false)
  const [driverPerfError,   setDriverPerfError]   = useState('')
  const [driverPdfLoading,  setDriverPdfLoading]  = useState(false)

  const lookupDriverPerf = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!driverIdInput.trim()) return
    setDriverPerfLoading(true); setDriverPerfError(''); setDriverPerf(null)
    try {
      const res = await reportingService.getDriverPerformance(driverIdInput.trim())
      setDriverPerf(res.data)
    } catch (ex: unknown) {
      setDriverPerfError(getErrorMessage(ex))
    } finally { setDriverPerfLoading(false) }
  }

  const downloadDriverPdf = async () => {
    setDriverPdfLoading(true)
    try {
      const res = await reportingService.exportDriverPdf(driverIdInput.trim())
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `driver-performance-${driverIdInput.trim()}.pdf`; a.click()
      URL.revokeObjectURL(url)
    } catch (ex: unknown) { setDriverPerfError(getErrorMessage(ex)) }
    finally { setDriverPdfLoading(false) }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="text-slate-800 font-semibold text-sm">Driver Performance Report</h2>
        <p className="text-slate-400 text-xs mt-0.5">Look up individual driver metrics and export PDF report</p>
      </div>
      <div className="p-6 space-y-5">
        <form onSubmit={lookupDriverPerf} className="flex gap-3">
          <input value={driverIdInput} onChange={e => setDriverIdInput(e.target.value)}
            placeholder="Enter Driver ID (e.g. DRV-001)"
            className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
          <button type="submit" disabled={driverPerfLoading || !driverIdInput.trim()}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition disabled:opacity-60">
            {driverPerfLoading ? 'Loading…' : 'Look Up'}
          </button>
          {driverPerf && (
            <button type="button" onClick={downloadDriverPdf} disabled={driverPdfLoading}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white text-sm font-medium transition disabled:opacity-60">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
              {driverPdfLoading ? 'Exporting…' : 'Export PDF'}
            </button>
          )}
        </form>

        <ErrorBanner message={driverPerfError} onDismiss={() => setDriverPerfError('')} />

        {driverPerf && (
          <div className="space-y-5">
            {/* Top KPI cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Driver ID',      value: driverPerf.driverId ?? driverIdInput,                                                                     color: 'text-slate-900' },
                { label: 'Total Manifests', value: driverPerf.totalManifests ?? driverPerf.totalDeliveries ?? '—',                                           color: 'text-slate-900' },
                { label: 'Completed',       value: driverPerf.completedManifests ?? driverPerf.completedDeliveries ?? '—',                                   color: 'text-emerald-600' },
                { label: 'Success Rate',    value: driverPerf.successRate != null ? `${Number(driverPerf.successRate).toFixed(1)}%` : '—',                   color: driverPerf.successRate >= 90 ? 'text-emerald-600' : driverPerf.successRate >= 70 ? 'text-amber-600' : 'text-red-600' },
              ].map(k => (
                <div key={k.label} className="border border-slate-200 rounded-xl p-4 text-center bg-white">
                  <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{k.label}</p>
                  <p className={`text-xl font-bold mt-1 break-all ${k.color}`}>{String(k.value)}</p>
                </div>
              ))}
            </div>

            {/* Distance + extra numeric metrics */}
            {(driverPerf.totalDistanceCovered != null || driverPerf.avgDeliveryTimeMinutes != null) && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {driverPerf.totalDistanceCovered != null && (
                  <div className="border border-slate-200 rounded-xl p-4 bg-white">
                    <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">Total Distance</p>
                    <p className="text-slate-900 text-lg font-bold mt-1">
                      {Number(driverPerf.totalDistanceCovered).toLocaleString(undefined, { maximumFractionDigits: 0 })}{' '}
                      <span className="text-slate-400 text-xs font-normal">km</span>
                    </p>
                  </div>
                )}
                {driverPerf.avgDeliveryTimeMinutes != null && (
                  <div className="border border-slate-200 rounded-xl p-4 bg-white">
                    <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">Avg Delivery Time</p>
                    <p className="text-slate-900 text-lg font-bold mt-1">
                      {driverPerf.avgDeliveryTimeMinutes}{' '}
                      <span className="text-slate-400 text-xs font-normal">min</span>
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Manifests by Status */}
            {driverPerf.manifestsByStatus && typeof driverPerf.manifestsByStatus === 'object' && !Array.isArray(driverPerf.manifestsByStatus) && Object.keys(driverPerf.manifestsByStatus).length > 0 && (
              <div>
                <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide mb-2">Manifests by Status</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {Object.entries(driverPerf.manifestsByStatus).map(([status, count]) => {
                    const s = status.toUpperCase()
                    const dot  = s === 'COMPLETED' ? 'bg-emerald-500' : s === 'CANCELLED' ? 'bg-red-400' : s.includes('TRANSIT') || s === 'STARTED' ? 'bg-blue-500' : 'bg-slate-400'
                    const text = s === 'COMPLETED' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : s === 'CANCELLED' ? 'text-red-700 bg-red-50 border-red-200' : s.includes('TRANSIT') || s === 'STARTED' ? 'text-blue-700 bg-blue-50 border-blue-200' : 'text-slate-700 bg-slate-50 border-slate-200'
                    return (
                      <div key={status} className={`rounded-xl border px-4 py-3 flex flex-col items-center gap-1 ${text}`}>
                        <div className="flex items-center gap-1.5">
                          <div className={`w-2 h-2 rounded-full ${dot}`} />
                          <p className="text-xs font-semibold uppercase tracking-wide">{status.replace(/_/g, ' ')}</p>
                        </div>
                        <p className="text-2xl font-bold">{String(count)}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Any remaining numeric/string fields not yet shown */}
            {(() => {
              const shown = new Set(['driverId','totalManifests','totalDeliveries','completedManifests','completedDeliveries','successRate','totalDistanceCovered','avgDeliveryTimeMinutes','manifestsByStatus'])
              const extras = Object.entries(driverPerf).filter(([k, v]) => !shown.has(k) && v != null && typeof v !== 'object')
              return extras.length > 0 ? (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50">
                        <th className="px-4 py-2.5 text-slate-500 text-xs font-semibold uppercase tracking-wide text-left">Metric</th>
                        <th className="px-4 py-2.5 text-slate-500 text-xs font-semibold uppercase tracking-wide text-left">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {extras.map(([k, v]) => (
                        <tr key={k} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 text-slate-500 text-xs font-medium capitalize">{k.replace(/([A-Z])/g, ' $1').trim()}</td>
                          <td className="px-4 py-2.5 text-slate-800 text-xs font-mono">{String(v)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null
            })()}
          </div>
        )}
      </div>
    </div>
  )
}
