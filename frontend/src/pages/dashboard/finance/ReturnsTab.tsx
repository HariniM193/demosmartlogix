import { useState } from 'react'
import toast from 'react-hot-toast'
import { pricingService } from '../../../api/services/pricingService'
import { useAuth } from '../../../context/AuthContext'
import { returnStatusColor } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── XIcon ─────────────────────────────────────────────────────────────────────
function XIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

// ── Inspect Modal ─────────────────────────────────────────────────────────────
const DISPOSITIONS = ['INSPECTED', 'RESTOCKED', 'REFUNDED', 'SCRAPPED'] as const
type Disposition = typeof DISPOSITIONS[number]

function InspectModal({
  ret,
  onClose,
  onSaved,
}: {
  ret: any
  onClose: () => void
  onSaved: () => void
}) {
  const [disposition, setDisposition] = useState<Disposition>('INSPECTED')
  const [notes,       setNotes]       = useState('')
  const [saving,      setSaving]      = useState(false)
  const [err,         setErr]         = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setErr('')
    try {
      const resultJson = JSON.stringify({ notes: notes.trim() || 'Inspected', disposition, inspector: 'manager' })
      await pricingService.inspectReturn(ret.returnId, { resultJson, status: disposition })
      toast.success(`Return #${ret.returnId} marked as ${disposition}`)
      onSaved()
    } catch (e2: any) {
      setErr(getErrorMessage(e2))
    } finally { setSaving(false) }
  }

  const dispositionColor: Record<Disposition, string> = {
    INSPECTED: 'bg-indigo-600',
    RESTOCKED:  'bg-blue-600',
    REFUNDED:   'bg-emerald-600',
    SCRAPPED:   'bg-red-600',
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="bg-teal-700 px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold text-sm">Warehouse Inspection</h3>
            <p className="text-teal-200 text-xs mt-0.5 font-mono">
              Return #{ret.returnId} · {ret.fulfillmentId}
            </p>
          </div>
          <button onClick={onClose} className="text-teal-200 hover:text-white"><XIcon /></button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          {err && <ErrorBanner message={err} onDismiss={() => setErr('')} />}

          <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 space-y-1">
            <p><span className="font-medium">Fulfillment:</span> {ret.fulfillmentId}</p>
            <p>
              <span className="font-medium">Current status:</span>{' '}
              <span className={`inline-flex px-2 py-0.5 rounded-full border font-medium text-xs ${returnStatusColor(ret.status ?? '')}`}>
                {ret.status ?? '—'}
              </span>
            </p>
            <p>
              <span className="font-medium">Pickup window:</span>{' '}
              {ret.pickupWindowStart ? new Date(ret.pickupWindowStart).toLocaleString() : '—'}
              {' → '}
              {ret.pickupWindowEnd   ? new Date(ret.pickupWindowEnd).toLocaleString()   : '—'}
            </p>
          </div>

          <div>
            <label className="text-slate-600 text-xs font-medium block mb-2">
              Disposition <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {DISPOSITIONS.map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDisposition(d)}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition ${
                    disposition === d
                      ? `${dispositionColor[d]} text-white border-transparent shadow-sm`
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {disposition === 'SCRAPPED' && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              <svg className="w-3.5 h-3.5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
              Item will be marked as scrapped — this action cannot be undone.
            </div>
          )}

          {disposition === 'REFUNDED' && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
              <svg className="w-3.5 h-3.5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Customer refund will be processed. Ensure payment reversal is initiated separately.
            </div>
          )}

          <div>
            <label className="text-slate-600 text-xs font-medium block mb-1.5">
              Inspection Notes
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              placeholder="Describe condition of item, damage notes, reason for disposition…"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 resize-none"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`flex-1 py-2.5 rounded-lg text-white text-sm font-medium disabled:opacity-60 transition ${dispositionColor[disposition]} hover:opacity-90`}
            >
              {saving ? 'Saving…' : `Mark as ${disposition}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── CSV Export ────────────────────────────────────────────────────────────────
function exportCSV(data: any[]) {
  const headers = ['Return ID', 'Fulfillment ID', 'Status', 'Pickup Window Start', 'Pickup Window End', 'Received At', 'Inspection Notes']
  const rows = data.map(r => {
    let notes = ''
    try {
      const p = JSON.parse(r.inspectionResultJson || r.resultJson || '{}')
      notes = p.notes ?? p.summary ?? ''
    } catch {}
    return [
      r.returnId,
      r.fulfillmentId ?? '',
      r.status ?? '',
      r.pickupWindowStart ? new Date(r.pickupWindowStart).toLocaleString() : '',
      r.pickupWindowEnd   ? new Date(r.pickupWindowEnd).toLocaleString()   : '',
      r.receivedAt        ? new Date(r.receivedAt).toLocaleString()        : '',
      notes,
    ]
  })
  const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `returns_${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ReturnsTab({ returns_, onRefresh }: { returns_: any[]; onRefresh?: () => void }) {
  const { user }         = useAuth()
  const role             = user?.role?.toUpperCase() ?? ''
  const canInspect       = ['LOGISTICS_MANAGER', 'ADMIN'].includes(role)

  const [statusFilter,  setStatusFilter]  = useState('ALL')
  const [search,        setSearch]        = useState('')
  const [inspecting,    setInspecting]    = useState<any>(null)

  const filtered = returns_.filter(r => {
    const matchStatus = statusFilter === 'ALL' || r.status?.toUpperCase() === statusFilter
    const q = search.toLowerCase()
    const matchSearch = !q || String(r.returnId).includes(q) || String(r.fulfillmentId ?? '').toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  const count = (s: string) => returns_.filter(r => r.status?.toUpperCase() === s).length
  const kpis = [
    { label: 'Total Returns',  value: returns_.length,                                            dot: 'bg-slate-500' },
    { label: 'Refunded',       value: count('REFUNDED'),                                           dot: 'bg-emerald-500' },
    { label: 'Restocked',      value: count('RESTOCKED'),                                          dot: 'bg-blue-500' },
    { label: 'Scrapped',       value: count('SCRAPPED'),                                           dot: 'bg-red-500' },
    { label: 'Pending / Insp', value: count('PENDING') + count('REQUESTED') + count('INSPECTED'), dot: 'bg-amber-500' },
  ]

  const needsInspection = (r: any) =>
    ['REQUESTED', 'PENDING'].includes((r.status ?? '').toUpperCase())

  return (
    <div className="space-y-6">
      {inspecting && (
        <InspectModal
          ret={inspecting}
          onClose={() => setInspecting(null)}
          onSaved={() => { setInspecting(null); onRefresh?.() }}
        />
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {kpis.map(k => (
          <div key={k.label} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <div className={`w-2 h-2 rounded-full ${k.dot} mb-1`} />
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{k.label}</p>
            <p className="text-2xl font-bold mt-1 text-slate-900">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-0">
            <h2 className="text-slate-800 font-semibold text-sm">Returns &amp; Refunds</h2>
            <p className="text-slate-400 text-xs mt-0.5">{filtered.length} of {returns_.length} records</p>
          </div>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Return ID or fulfillment…"
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 w-48"
          />
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 focus:outline-none focus:ring-1 focus:ring-teal-500"
          >
            {['ALL', 'REQUESTED', 'INSPECTED', 'REFUNDED', 'RESTOCKED', 'SCRAPPED', 'PENDING'].map(s => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-50 transition"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>
          )}
          <button
            onClick={() => exportCSV(filtered)}
            disabled={filtered.length === 0}
            className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-medium transition disabled:opacity-50"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export CSV
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2 text-center px-6">
            <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            <p className="text-slate-500 text-sm font-medium">No returns found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  {['Return ID', 'Fulfillment ID', 'Pickup Window Start', 'Pickup Window End', 'Status', 'Inspection Result', ...(canInspect ? ['Action'] : [])].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r: any) => {
                  let resultSummary = '—'
                  try {
                    const parsed = JSON.parse(r.inspectionResultJson || r.resultJson || '{}')
                    resultSummary = parsed.notes ?? parsed.summary ?? (typeof parsed === 'string' ? parsed : Object.keys(parsed).length > 0 ? JSON.stringify(parsed).slice(0, 60) : '—')
                  } catch {}
                  return (
                    <tr key={r.returnId} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs text-teal-700 font-semibold">{r.returnId}</td>
                      <td className="px-5 py-3.5 text-slate-600 text-xs">{r.fulfillmentId ?? '—'}</td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs whitespace-nowrap">
                        {r.pickupWindowStart ? new Date(r.pickupWindowStart).toLocaleString() : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs whitespace-nowrap">
                        {r.pickupWindowEnd ? new Date(r.pickupWindowEnd).toLocaleString() : '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${returnStatusColor(r.status ?? '')}`}>
                          {r.status ?? '—'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs max-w-xs truncate">{resultSummary}</td>
                      {canInspect && (
                        <td className="px-5 py-3.5">
                          {needsInspection(r) ? (
                            <button
                              onClick={() => setInspecting(r)}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-100 hover:bg-teal-200 text-teal-800 transition whitespace-nowrap"
                            >
                              Inspect
                            </button>
                          ) : r.status?.toUpperCase() === 'INSPECTED' ? (
                            <button
                              onClick={() => setInspecting(r)}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-100 hover:bg-indigo-200 text-indigo-800 transition whitespace-nowrap"
                            >
                              Set Disposition
                            </button>
                          ) : (
                            <span className="text-slate-300 text-xs">—</span>
                          )}
                        </td>
                      )}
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
