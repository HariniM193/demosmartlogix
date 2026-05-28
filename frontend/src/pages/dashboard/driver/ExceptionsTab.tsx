import { useState, useEffect } from 'react'
import { driverService } from '../../../api/services/driverService'
import { DLQ_THRESHOLD, XIcon } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── Report Exception Modal ────────────────────────────────────────────────────
function ReportModal({ driverId, onClose, onReported }: {
  driverId: string; onClose: () => void; onReported: () => void
}) {
  const [fulfillmentId, setFulfillmentId] = useState('')
  const [reasonCode,    setReasonCode]    = useState('')
  const [details,       setDetails]       = useState('')
  const [reasonCodes,   setReasonCodes]   = useState<string[]>([])
  const [saving,        setSaving]        = useState(false)
  const [err,           setErr]           = useState('')

  useEffect(() => {
    driverService.getReasonCodes()
      .then(r => setReasonCodes(r.data ?? []))
      .catch(() => {})
  }, [])

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!fulfillmentId.trim()) { setErr('Fulfillment ID is required'); return }
    if (!reasonCode)           { setErr('Please select a reason code'); return }
    setSaving(true); setErr('')
    try {
      await driverService.reportException({ fulfillmentId: fulfillmentId.trim(), driverId, reasonCode, details })
      onReported()
    } catch (ex: any) {
      setErr(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="bg-amber-600 px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold text-sm">Report Exception</h3>
            <p className="text-amber-100 text-xs mt-0.5">Flag a delivery problem for dispatcher review</p>
          </div>
          <button onClick={onClose} className="text-amber-200 hover:text-white"><XIcon /></button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <ErrorBanner message={err} onDismiss={() => setErr('')} />

          <div>
            <label className="text-slate-600 text-xs font-medium block mb-1.5">
              Order / Fulfillment ID <span className="text-red-400">*</span>
            </label>
            <input value={fulfillmentId} onChange={e => setFulfillmentId(e.target.value)}
              placeholder="e.g. f-001"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-amber-500" />
          </div>

          <div>
            <label className="text-slate-600 text-xs font-medium block mb-1.5">
              Reason <span className="text-red-400">*</span>
            </label>
            <select value={reasonCode} onChange={e => setReasonCode(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 bg-white">
              <option value="">Select reason…</option>
              {reasonCodes.map(rc => (
                <option key={rc} value={rc}>{rc.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-slate-600 text-xs font-medium block mb-1.5">Details</label>
            <textarea value={details} onChange={e => setDetails(e.target.value)} rows={3}
              placeholder="Additional context about the issue…"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 resize-none" />
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium disabled:opacity-60 transition">
              {saving ? 'Reporting…' : 'Submit Exception'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ExceptionsTab({ exceptions, driverId, onRefresh }: {
  exceptions: any[]; driverId: string; onRefresh: () => void
}) {
  const [section,      setSection]      = useState<'open' | 'escalated'>('open')
  const [showReport,   setShowReport]   = useState(false)
  const [escalating,   setEscalating]   = useState<string | number | null>(null)
  const [actionErr,    setActionErr]    = useState('')

  const isOpen      = (ex: any) => (ex.status ?? '').toUpperCase() !== 'ESCALATED'
  const isEscalated = (ex: any) => (ex.status ?? '').toUpperCase() === 'ESCALATED'
  const isDLQ       = (ex: any) => (ex.retryCount ?? 0) >= DLQ_THRESHOLD

  const openList      = exceptions.filter(isOpen)
  const escalatedList = exceptions.filter(isEscalated)
  const dlqCount      = escalatedList.length
  const displayed     = section === 'open' ? openList : escalatedList

  const handleEscalate = async (ex: any) => {
    setEscalating(ex.exceptionId); setActionErr('')
    try {
      await driverService.escalateException(ex.exceptionId)
      onRefresh()
    } catch (e: any) {
      setActionErr(getErrorMessage(e))
    } finally { setEscalating(null) }
  }

  return (
    <div className="space-y-6">
      {showReport && (
        <ReportModal
          driverId={driverId}
          onClose={() => setShowReport(false)}
          onReported={() => { setShowReport(false); onRefresh() }}
        />
      )}

      {/* Info / action banner */}
      <div className="flex items-center justify-between gap-4 px-5 py-4 rounded-xl bg-amber-50 border border-amber-200 flex-wrap">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center shrink-0 mt-0.5">
            <svg className="w-4 h-4 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
            </svg>
          </div>
          <div>
            <p className="text-amber-800 text-xs font-semibold">Delivery Exception Reporting</p>
            <p className="text-amber-700 text-xs mt-0.5">
              After {DLQ_THRESHOLD} retries for the same order, the exception is auto-escalated to dispatcher.
            </p>
          </div>
        </div>
        <button onClick={() => setShowReport(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition shrink-0">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Report Exception
        </button>
      </div>

      {actionErr && (
        <ErrorBanner message={actionErr} onDismiss={() => setActionErr('')} />
      )}

      {/* Main card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h3 className="text-slate-800 font-semibold text-sm flex items-center gap-2">
              My Exceptions
              {dlqCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-semibold">
                  ⚡ {dlqCount} Escalated
                </span>
              )}
            </h3>
            <p className="text-slate-400 text-xs mt-0.5">Exceptions you've reported · {exceptions.length} total</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={onRefresh}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-50 border border-slate-200 transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>

            {/* Toggle pills */}
            <div className="flex items-center bg-slate-100 rounded-lg p-1">
              {(['open', 'escalated'] as const).map(s => (
                <button key={s} onClick={() => setSection(s)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition capitalize ${section === s
                    ? s === 'escalated' ? 'bg-red-500 text-white shadow-sm' : 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'}`}>
                  {s} · {s === 'open' ? openList.length : escalatedList.length}
                </button>
              ))}
            </div>
          </div>
        </div>

        {displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
              <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-center">
              <p className="text-slate-600 text-sm font-medium">All clear!</p>
              <p className="text-slate-400 text-xs mt-0.5">{section === 'open' ? 'No open exceptions' : 'No escalated exceptions'}</p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {displayed.map(ex => {
              const escalated = isEscalated(ex)
              const highRisk  = isDLQ(ex) || escalated
              const busy      = escalating === ex.exceptionId
              return (
                <div key={ex.exceptionId} className={`px-6 py-5 flex items-start gap-4 ${highRisk ? 'bg-red-50/30' : ''}`}>
                  {/* Status dot */}
                  <div className={`w-2.5 h-2.5 rounded-full mt-2 shrink-0 ${escalated ? 'bg-red-500 animate-pulse' : 'bg-amber-400'}`} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      {escalated && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 uppercase tracking-wide">
                          ESCALATED
                        </span>
                      )}
                      {!escalated && highRisk && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700 uppercase tracking-wide">
                          DLQ
                        </span>
                      )}
                      <span className="font-mono text-xs font-semibold text-slate-500">#{ex.exceptionId}</span>
                      <span className="text-slate-300 text-xs">·</span>
                      <span className="font-mono text-xs text-slate-800 break-all">{ex.fulfillmentId}</span>
                    </div>

                    <p className="text-slate-900 text-sm font-semibold">{ex.reasonCode?.replace(/_/g, ' ') ?? 'Unknown reason'}</p>

                    {ex.suggestedAction && (
                      <p className="text-slate-500 text-xs mt-1">
                        <span className="font-semibold text-slate-600">Suggested: </span>
                        {ex.suggestedAction.replace(/_/g, ' ')}
                      </p>
                    )}
                    {ex.details && (
                      <p className="text-slate-500 text-xs mt-0.5 italic">{ex.details}</p>
                    )}

                    <div className="flex gap-4 mt-2 text-xs text-slate-400 flex-wrap">
                      <span>Raised: {ex.raisedAt ? new Date(ex.raisedAt).toLocaleString() : '—'}</span>
                      <span className={`font-semibold ${highRisk ? 'text-red-500' : 'text-slate-500'}`}>
                        Retries: {ex.retryCount ?? 0}{(ex.retryCount ?? 0) >= DLQ_THRESHOLD ? ' — threshold reached' : ''}
                      </span>
                    </div>
                  </div>

                  {/* Action: escalate if OPEN and can be escalated */}
                  {!escalated && (
                    <button
                      onClick={() => handleEscalate(ex)}
                      disabled={busy}
                      className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition bg-amber-100 hover:bg-amber-200 text-amber-800 disabled:opacity-60">
                      {busy ? 'Escalating…' : 'Escalate'}
                    </button>
                  )}
                  {escalated && (
                    <span className="shrink-0 px-2 py-1 rounded-full bg-red-100 text-red-600 text-xs font-medium whitespace-nowrap">
                      Dispatcher review
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
