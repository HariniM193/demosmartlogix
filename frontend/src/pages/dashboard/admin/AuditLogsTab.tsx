import { useState, useEffect, useCallback } from 'react'
import { auditLogService } from '../../../api/services/auditLogService'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

const ACTION_COLORS: Record<string, string> = {
  CREATE:                'bg-emerald-100 text-emerald-700 border border-emerald-200',
  UPDATE:                'bg-blue-100 text-blue-700 border border-blue-200',
  DELETE:                'bg-red-100 text-red-700 border border-red-200',
  LOGIN:                 'bg-indigo-100 text-indigo-700 border border-indigo-200',
  LOGOUT:                'bg-slate-100 text-slate-600 border border-slate-200',
  APPROVE:               'bg-teal-100 text-teal-700 border border-teal-200',
  REJECT:                'bg-orange-100 text-orange-700 border border-orange-200',
  // Carrier booking events
  CARRIER_BOOKED:        'bg-purple-100 text-purple-700 border border-purple-200',
  CARRIER_STATUS_UPDATE: 'bg-blue-100 text-blue-700 border border-blue-200',
  // Delivery / fulfilment
  DELIVERED:             'bg-emerald-100 text-emerald-700 border border-emerald-200',
  COMPLETED:             'bg-emerald-100 text-emerald-700 border border-emerald-200',
  CANCELLED:             'bg-red-100 text-red-700 border border-red-200',
  IN_TRANSIT:            'bg-sky-100 text-sky-700 border border-sky-200',
}

function actionChip(action: string) {
  const cls = ACTION_COLORS[(action ?? '').toUpperCase()] ?? 'bg-slate-100 text-slate-600 border border-slate-200'
  return (
    <span className={`px-2 py-0.5 rounded-lg text-xs font-mono font-semibold ${cls}`}>
      {action ?? '—'}
    </span>
  )
}

export default function AuditLogsTab() {
  const [logs,    setLogs]    = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [err,     setErr]     = useState('')

  // Filters
  const [filterAction,       setFilterAction]       = useState('')
  const [filterResourceType, setFilterResourceType] = useState('')
  const [filterUserId,       setFilterUserId]       = useState('')
  const [search,             setSearch]             = useState('')

  const load = useCallback(async () => {
    setLoading(true); setErr('')
    try {
      const params: { action?: string; resourceType?: string; userId?: number } = {}
      if (filterAction.trim())       params.action       = filterAction.trim()
      if (filterResourceType.trim()) params.resourceType = filterResourceType.trim()
      if (filterUserId.trim())       params.userId       = Number(filterUserId.trim())
      const res = await auditLogService.getAll(params)
      setLogs(Array.isArray(res.data) ? res.data : [])
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex))
      setLogs([])
    } finally { setLoading(false) }
  }, [filterAction, filterResourceType, filterUserId])

  useEffect(() => { load() }, [load])

  // Auto-refresh every 15 seconds so new audit entries appear without manual reload
  useEffect(() => {
    const id = setInterval(load, 15000)
    return () => clearInterval(id)
  }, [load])

  const q = search.trim().toLowerCase()
  const filtered = q
    ? logs.filter(l =>
        (l.action        ?? '').toLowerCase().includes(q) ||
        (l.resourceType  ?? '').toLowerCase().includes(q) ||
        (l.resourceId    ?? '').toLowerCase().includes(q) ||
        String(l.userId  ?? '').toLowerCase().includes(q) ||
        (l.detailsJson   ?? '').toLowerCase().includes(q))
    : logs

  return (
    <div className="space-y-5">
      {/* Filter bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-5 py-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Filters</p>
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Action verb</label>
            <input value={filterAction} onChange={e => setFilterAction(e.target.value)}
              placeholder="e.g. CREATE"
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-400 w-36" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Resource type</label>
            <input value={filterResourceType} onChange={e => setFilterResourceType(e.target.value)}
              placeholder="e.g. CARRIER"
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-400 w-36" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">User ID</label>
            <input value={filterUserId} onChange={e => setFilterUserId(e.target.value)}
              placeholder="e.g. 42" type="number"
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-400 w-28" />
          </div>
          <button onClick={load}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold transition">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            Apply
          </button>
          <button onClick={() => { setFilterAction(''); setFilterResourceType(''); setFilterUserId('') }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 text-xs hover:bg-slate-50 transition">
            Reset
          </button>
        </div>
      </div>

      {/* Table card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
              Audit Log
            </h2>
            <p className="text-slate-400 text-xs mt-0.5">
              System-wide action trail from <span className="font-mono">audit_log</span> ·{' '}
              {filtered.length} entr{filtered.length !== 1 ? 'ies' : 'y'}
              {search && ` matching "${search}"`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none"
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search logs…"
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-400 w-44" />
            </div>
            <button onClick={load}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs hover:bg-slate-50 transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        <ErrorBanner message={err} onDismiss={() => setErr('')} />

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-5 h-5 border-2 border-slate-300 border-t-rose-600 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-14 gap-3 text-center px-6">
            <svg className="w-12 h-12 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
            </svg>
            <p className="text-slate-500 text-sm font-medium">No audit entries found</p>
            <p className="text-slate-400 text-xs max-w-xs">
              {search ? `No entries match "${search}".` : 'No audit log entries yet. Actions performed in the system will appear here.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Audit ID', 'Timestamp', 'User ID', 'Action', 'Resource Type', 'Resource ID', 'Details'].map(h => (
                    <th key={h} className="px-4 py-3 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((l: any) => (
                  <tr key={l.auditId} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap">#{l.auditId}</td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {l.timestamp ? new Date(l.timestamp).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">
                      {l.userId != null ? l.userId : <span className="text-slate-300 italic">system</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{actionChip(l.action)}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {l.resourceType ? (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                          {l.resourceType}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-teal-700 whitespace-nowrap">
                      {l.resourceId ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-[260px]">
                      {l.detailsJson ? (
                        <span className="truncate block" title={l.detailsJson}>{l.detailsJson}</span>
                      ) : <span className="text-slate-300 italic">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
