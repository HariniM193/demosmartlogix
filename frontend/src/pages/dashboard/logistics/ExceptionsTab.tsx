import { useState } from 'react'

const statusBadge = (ex: any): { label: string; cls: string } => {
  const action = (ex.suggestedAction ?? '').toUpperCase()
  const status = (ex.status ?? '').toUpperCase()
  if (action === 'RETURN_TO_HUB')
    return { label: 'Return to Hub', cls: 'bg-red-100 text-red-700 border-red-200' }
  if (status === 'ESCALATED')
    return { label: 'Escalated', cls: 'bg-orange-100 text-orange-700 border-orange-200' }
  if (status === 'RESOLVED')
    return { label: 'Resolved', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' }
  return { label: 'Open', cls: 'bg-amber-100 text-amber-700 border-amber-200' }
}

export default function ExceptionsTab({
  exceptions,
  onRefresh,
}: {
  exceptions: any[]
  onRefresh: () => void
}) {
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search,       setSearch]       = useState('')

  const open      = exceptions.filter(e => (e.status ?? '').toUpperCase() === 'OPEN').length
  const escalated = exceptions.filter(e => (e.status ?? '').toUpperCase() === 'ESCALATED').length
  const returnHub = exceptions.filter(e => (e.suggestedAction ?? '').toUpperCase() === 'RETURN_TO_HUB').length

  const filtered = exceptions.filter(ex => {
    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      (ex.fulfillmentId ?? '').toLowerCase().includes(q) ||
      (ex.reasonCode    ?? '').toLowerCase().includes(q) ||
      String(ex.exceptionId ?? '').includes(q)
    const matchStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'OPEN'          && (ex.status ?? '').toUpperCase() === 'OPEN') ||
      (statusFilter === 'ESCALATED'     && (ex.status ?? '').toUpperCase() === 'ESCALATED') ||
      (statusFilter === 'RETURN_TO_HUB' && (ex.suggestedAction ?? '').toUpperCase() === 'RETURN_TO_HUB')
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total',          value: exceptions.length, color: 'text-slate-900',   dot: 'bg-slate-400' },
          { label: 'Open',           value: open,              color: 'text-amber-700',   dot: 'bg-amber-400' },
          { label: 'Escalated',      value: escalated,         color: 'text-orange-700',  dot: 'bg-orange-400' },
          { label: 'Return to Hub',  value: returnHub,         color: 'text-red-700',     dot: 'bg-red-500' },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <div className={`w-2 h-2 rounded-full ${k.dot} mb-1`} />
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{k.label}</p>
            <p className={`text-2xl font-bold mt-1 ${k.color}`}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-0">
            <h2 className="text-slate-800 font-semibold text-sm">Delivery Exceptions</h2>
            <p className="text-slate-400 text-xs mt-0.5">
              {filtered.length} of {exceptions.length} exceptions
            </p>
          </div>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search fulfillment ID or reason…"
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-52"
          />
          <div className="flex gap-1">
            {[
              { key: 'ALL',          label: 'All' },
              { key: 'OPEN',         label: 'Open' },
              { key: 'ESCALATED',    label: 'Escalated' },
              { key: 'RETURN_TO_HUB',label: 'Return Hub' },
            ].map(f => (
              <button
                key={f.key}
                onClick={() => setStatusFilter(f.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  statusFilter === f.key
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <button
            onClick={onRefresh}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-50 transition"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            Refresh
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-2">
            <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-slate-400 text-sm">No exceptions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  {['ID', 'Fulfillment', 'Reason', 'Driver', 'Retries', 'Status', 'Raised At'].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((ex: any) => {
                  const badge = statusBadge(ex)
                  const isHub = (ex.suggestedAction ?? '').toUpperCase() === 'RETURN_TO_HUB'
                  return (
                    <tr key={ex.exceptionId} className={`hover:bg-slate-50 transition-colors ${isHub ? 'bg-red-50/40' : ''}`}>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 font-semibold">#{ex.exceptionId}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-blue-700 font-semibold">{ex.fulfillmentId ?? '—'}</td>
                      <td className="px-5 py-3.5 text-slate-700 text-xs font-medium">
                        {ex.reasonCode?.replace(/_/g, ' ') ?? '—'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs font-mono">{ex.raisedBy ?? '—'}</td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs font-bold ${(ex.retryCount ?? 0) >= 3 ? 'text-red-600' : 'text-slate-600'}`}>
                          {ex.retryCount ?? 0}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-semibold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-400 text-xs whitespace-nowrap">
                        {ex.raisedAt ? new Date(ex.raisedAt).toLocaleString() : '—'}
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
