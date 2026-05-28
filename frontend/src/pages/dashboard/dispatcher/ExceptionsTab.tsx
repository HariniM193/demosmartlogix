import { useState } from 'react'
import { driverService } from '../../../api/services/driverService'
import { pricingService } from '../../../api/services/pricingService'
import { DLQ_THRESHOLD, XIcon } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── Send to Hub modal — creates a Return record + resolves the exception ──────
function SendToHubModal({ exception: ex, onClose, onDone }: { exception: any; onClose: () => void; onDone: () => void }) {
  const now   = new Date()
  const plus1 = new Date(now.getTime() + 60 * 60 * 1000)       // +1 h
  const plus4 = new Date(now.getTime() + 4 * 60 * 60 * 1000)   // +4 h
  const fmt   = (d: Date) => d.toISOString().slice(0, 16)       // "YYYY-MM-DDTHH:mm"

  const [windowStart, setWindowStart] = useState(fmt(plus1))
  const [windowEnd,   setWindowEnd]   = useState(fmt(plus4))
  const [notes,       setNotes]       = useState('')
  const [saving,      setSaving]      = useState(false)
  const [err,         setErr]         = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!windowStart || !windowEnd) { setErr('Pickup window dates are required'); return }
    if (new Date(windowEnd) <= new Date(windowStart)) { setErr('Window end must be after window start'); return }
    setSaving(true); setErr('')
    try {
      // 1. Create the Return record in pricingrule-service
      await pricingService.createReturn({
        fulfillmentId:    ex.fulfillmentId,
        pickupWindowStart: windowStart,
        pickupWindowEnd:   windowEnd,
      })
      // 2. Resolve the exception (marks it closed)
      await driverService.resolveException(
        ex.exceptionId,
        notes.trim() || `Returned to hub. Pickup window: ${windowStart} – ${windowEnd}`
      )
      onDone()
    } catch (e2: any) {
      setErr(getErrorMessage(e2))
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="bg-blue-700 px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold text-sm">Send to Hub</h3>
            <p className="text-blue-200 text-xs mt-0.5 font-mono">#{ex.exceptionId} · {ex.fulfillmentId}</p>
          </div>
          <button onClick={onClose} className="text-blue-200 hover:text-white"><XIcon /></button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          {err && <ErrorBanner message={err} onDismiss={() => setErr('')} />}

          <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 space-y-1">
            <p><span className="font-medium">Order:</span> {ex.fulfillmentId}</p>
            <p><span className="font-medium">Reason:</span> {ex.reasonCode?.replace(/_/g, ' ') ?? '—'}</p>
            <p><span className="font-medium">Retries:</span> {ex.retryCount ?? 0} — item could not be delivered</p>
          </div>

          <p className="text-slate-600 text-sm">
            Set a pickup window for the driver to collect the undelivered item and return it to the hub.
            A <strong>Return</strong> record will be created in Finance automatically.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-600 text-xs font-medium block mb-1.5">
                Pickup Window Start <span className="text-red-400">*</span>
              </label>
              <input type="datetime-local" value={windowStart} onChange={e => setWindowStart(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" />
            </div>
            <div>
              <label className="text-slate-600 text-xs font-medium block mb-1.5">
                Pickup Window End <span className="text-red-400">*</span>
              </label>
              <input type="datetime-local" value={windowEnd} onChange={e => setWindowEnd(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" />
            </div>
          </div>

          <div>
            <label className="text-slate-600 text-xs font-medium block mb-1.5">Notes (optional)</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
              placeholder="Any additional instructions for the hub return…"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none" />
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium disabled:opacity-60 transition">
              {saving ? 'Creating Return…' : 'Send to Hub & Resolve'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Escalate confirmation ─────────────────────────────────────────────────────
function EscalateModal({ exception: ex, onClose, onEscalated }: { exception: any; onClose: () => void; onEscalated: () => void }) {
  const [saving, setSaving] = useState(false)
  const [err,    setErr]    = useState('')

  const submit = async () => {
    setSaving(true); setErr('')
    try {
      await driverService.escalateException(ex.exceptionId)
      onEscalated()
    } catch (ex2: any) {
      setErr(getErrorMessage(ex2))
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="bg-red-600 px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold text-sm">Escalate Exception</h3>
            <p className="text-red-100 text-xs mt-0.5 font-mono">#{ex.exceptionId} · {ex.fulfillmentId}</p>
          </div>
          <button onClick={onClose} className="text-red-200 hover:text-white"><XIcon /></button>
        </div>
        <div className="p-6 space-y-4">
          {err && <ErrorBanner message={err} onDismiss={() => setErr('')} />}
          <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 space-y-1">
            <p><span className="font-medium">Reason:</span> {ex.reasonCode?.replace(/_/g, ' ') ?? '—'}</p>
            {ex.suggestedAction && <p><span className="font-medium">Suggested:</span> {ex.suggestedAction}</p>}
            <p><span className="font-medium">Retries:</span> {ex.retryCount ?? 0}</p>
          </div>
          <p className="text-slate-600 text-sm">
            This will escalate the exception status to <strong>ESCALATED</strong> — the driver will be notified and dispatcher intervention is required.
          </p>
          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
              Cancel
            </button>
            <button onClick={submit} disabled={saving}
              className="flex-1 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium disabled:opacity-60 transition">
              {saving ? 'Escalating…' : 'Escalate'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function ResolveModal({ exception: ex, onClose, onResolved }: { exception: any; onClose: () => void; onResolved: () => void }) {
  const [notes,  setNotes]  = useState('')
  const [saving, setSaving] = useState(false)
  const [err,    setErr]    = useState('')

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!notes.trim()) { setErr('Resolution notes are required'); return }
    setSaving(true); setErr('')
    try {
      await driverService.resolveException(ex.exceptionId, notes.trim())
      onResolved()
    } catch (ex2: any) {
      setErr(getErrorMessage(ex2))
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="bg-amber-600 px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold text-sm">Resolve Exception</h3>
            <p className="text-amber-100 text-xs mt-0.5 font-mono">#{ex.exceptionId} · {ex.fulfillmentId}</p>
          </div>
          <button onClick={onClose} className="text-amber-200 hover:text-white"><XIcon /></button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <ErrorBanner message={err} onDismiss={() => setErr('')} />
          <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 space-y-1">
            <p><span className="font-medium">Reason:</span> {ex.reasonCode?.replace(/_/g, ' ') ?? '—'}</p>
            {ex.suggestedAction && <p><span className="font-medium">Suggested:</span> {ex.suggestedAction}</p>}
            <p><span className="font-medium">Retries:</span> {ex.retryCount ?? 0}</p>
          </div>
          <div>
            <label className="text-slate-600 text-xs font-medium block mb-2">
              Resolution Notes <span className="text-red-400">*</span>
            </label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
              placeholder="Describe how the exception was resolved…"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 resize-none" />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium disabled:opacity-60 transition">
              {saving ? 'Resolving…' : 'Mark Resolved'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Approve Re-delivery confirmation ─────────────────────────────────────────
function RetryModal({ exception: ex, onClose, onApproved }: { exception: any; onClose: () => void; onApproved: () => void }) {
  const [saving, setSaving] = useState(false)
  const [err,    setErr]    = useState('')

  const submit = async () => {
    setSaving(true); setErr('')
    try {
      await driverService.resolveException(
        ex.exceptionId,
        `Re-delivery approved by dispatcher. Driver to reattempt delivery for ${ex.fulfillmentId}.`
      )
      onApproved()
    } catch (ex2: any) {
      setErr(getErrorMessage(ex2))
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="bg-teal-700 px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold text-sm">Approve Re-delivery</h3>
            <p className="text-teal-100 text-xs mt-0.5 font-mono">#{ex.exceptionId} · {ex.fulfillmentId}</p>
          </div>
          <button onClick={onClose} className="text-teal-200 hover:text-white"><XIcon /></button>
        </div>
        <div className="p-6 space-y-4">
          {err && <ErrorBanner message={err} onDismiss={() => setErr('')} />}
          <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 space-y-1">
            <p><span className="font-medium">Order:</span> {ex.fulfillmentId}</p>
            <p><span className="font-medium">Reason:</span> {ex.reasonCode?.replace(/_/g, ' ') ?? '—'}</p>
            <p><span className="font-medium">Retries so far:</span> {ex.retryCount ?? 0}</p>
          </div>
          <p className="text-slate-600 text-sm">
            Approving re-delivery will resolve this exception and allow the driver to reattempt delivery on their next route run.
            The retry count will continue to increment if further exceptions are raised.
          </p>
          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
              Cancel
            </button>
            <button onClick={submit} disabled={saving}
              className="flex-1 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium disabled:opacity-60 transition">
              {saving ? 'Approving…' : 'Approve Re-delivery'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ExceptionsTab({ exceptions, onRefresh }: { exceptions: any[]; onRefresh: () => void }) {
  const [exFilter,     setExFilter]     = useState('ALL')
  const [resolvingEx,  setResolvingEx]  = useState<any>(null)
  const [escalatingEx, setEscalatingEx] = useState<any>(null)
  const [hubEx,        setHubEx]        = useState<any>(null)
  const [retryEx,      setRetryEx]      = useState<any>(null)

  const isDLQ     = (ex: any) => (ex.retryCount ?? 0) >= DLQ_THRESHOLD
  const dlqCount  = exceptions.filter(isDLQ).length

  const filteredExceptions = exceptions.filter(ex => {
    if (exFilter === 'DLQ')    return isDLQ(ex)
    if (exFilter === 'ACTIVE') return !isDLQ(ex)
    return true
  })

  return (
    <div className="space-y-4">
      {resolvingEx && (
        <ResolveModal
          exception={resolvingEx}
          onClose={() => setResolvingEx(null)}
          onResolved={() => { setResolvingEx(null); onRefresh() }}
        />
      )}
      {escalatingEx && (
        <EscalateModal
          exception={escalatingEx}
          onClose={() => setEscalatingEx(null)}
          onEscalated={() => { setEscalatingEx(null); onRefresh() }}
        />
      )}
      {hubEx && (
        <SendToHubModal
          exception={hubEx}
          onClose={() => setHubEx(null)}
          onDone={() => { setHubEx(null); onRefresh() }}
        />
      )}
      {retryEx && (
        <RetryModal
          exception={retryEx}
          onClose={() => setRetryEx(null)}
          onApproved={() => { setRetryEx(null); onRefresh() }}
        />
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm flex items-center gap-2">
              Exception Queue / DLQ
              {dlqCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold">{dlqCount} DLQ</span>
              )}
            </h2>
            <p className="text-slate-400 text-xs mt-0.5">
              Exceptions with ≥{DLQ_THRESHOLD} retries are escalated to Dead Letter Queue and require manual intervention.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onRefresh}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>
            {['ALL', 'ACTIVE', 'DLQ'].map(f => (
              <button key={f} onClick={() => setExFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${exFilter === f
                  ? f === 'DLQ' ? 'bg-red-600 text-white' : 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {f} {f === 'DLQ' ? `(${dlqCount})` : f === 'ACTIVE' ? `(${exceptions.length - dlqCount})` : `(${exceptions.length})`}
              </button>
            ))}
          </div>
        </div>

        {filteredExceptions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-2">
            <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-slate-400 text-sm">
              {exFilter === 'DLQ' ? 'No DLQ items' : exFilter === 'ACTIVE' ? 'No active exceptions' : 'All clear — no open exceptions'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredExceptions.map((ex) => {
              const dead = isDLQ(ex)
              return (
                <div key={ex.exceptionId}
                  className={`px-6 py-4 flex items-start gap-4 ${dead ? 'bg-red-50/50' : ''}`}>
                  <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${dead ? 'bg-red-600 animate-pulse' : 'bg-amber-400'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {dead && <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-700 uppercase tracking-wide">DLQ</span>}
                      <span className="font-mono text-xs font-semibold text-slate-600">#{ex.exceptionId}</span>
                      <span className="text-slate-400 text-xs">·</span>
                      <span className="font-mono text-xs text-slate-700 break-all">{ex.fulfillmentId}</span>
                    </div>
                    <p className="text-slate-800 text-sm font-semibold mt-1">{ex.reasonCode?.replace(/_/g, ' ') ?? 'Unknown reason'}</p>
                    {ex.suggestedAction && <p className="text-slate-500 text-xs mt-0.5">{ex.suggestedAction}</p>}
                    <div className="flex gap-4 mt-1.5 text-xs text-slate-400 flex-wrap">
                      <span>Raised: {ex.raisedAt ? new Date(ex.raisedAt).toLocaleString() : '—'}</span>
                      <span className={`font-medium ${(ex.retryCount ?? 0) >= DLQ_THRESHOLD ? 'text-red-600' : 'text-slate-600'}`}>
                        Retries: {ex.retryCount ?? 0} {dead ? '— escalated to DLQ' : ''}
                      </span>
                      {ex.status && <span>Status: {ex.status}</span>}
                    </div>
                  </div>
                  <div className="shrink-0 flex flex-col gap-1.5">
                    {/* Non-DLQ: approve retry (when suggested) or manual escalate */}
                    {!dead && (ex.suggestedAction ?? '').toUpperCase() === 'RETRY' && (
                      <button onClick={() => setRetryEx(ex)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium transition bg-teal-100 hover:bg-teal-200 text-teal-800">
                        Approve Re-delivery
                      </button>
                    )}
                    {!dead && (ex.suggestedAction ?? '').toUpperCase() !== 'RETRY' && (
                      <button onClick={() => setEscalatingEx(ex)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium transition bg-red-100 hover:bg-red-200 text-red-700">
                        Escalate
                      </button>
                    )}
                    {/* DLQ + RETURN_TO_HUB: create Return record and resolve */}
                    {dead && (ex.suggestedAction ?? '').toUpperCase() === 'RETURN_TO_HUB' && (
                      <button onClick={() => setHubEx(ex)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium transition bg-blue-700 hover:bg-blue-800 text-white">
                        Send to Hub
                      </button>
                    )}
                    <button onClick={() => setResolvingEx(ex)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${dead
                        ? 'bg-red-100 hover:bg-red-200 text-red-700'
                        : 'bg-amber-100 hover:bg-amber-200 text-amber-800'}`}>
                      Resolve
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
