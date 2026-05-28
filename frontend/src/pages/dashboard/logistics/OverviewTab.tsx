import { ManagerTab, fulfillmentStatusDot } from './shared'

export default function OverviewTab({ fulfillments, depots, zones, merchants, returnsCount = 0, onTabChange }: {
  fulfillments: any[]; depots: any[]; zones: any[]; merchants: any[]
  returnsCount?: number
  onTabChange: (t: ManagerTab) => void
}) {
  const inTransit    = fulfillments.filter(f => ['IN_TRANSIT','CONFIRMED','BOOKED'].includes((f.status ?? '').toUpperCase())).length
  const delivered    = fulfillments.filter(f => ['DELIVERED','COMPLETED'].includes((f.status ?? '').toUpperCase())).length
  const pending      = fulfillments.filter(f => ['PENDING','PENDING_REVIEW','REVIEW'].includes((f.status ?? '').toUpperCase())).length
  const cancelled    = fulfillments.filter(f => (f.status ?? '').toUpperCase() === 'CANCELLED').length
  const failed       = fulfillments.filter(f => (f.status ?? '').toUpperCase() === 'FAILED').length
  const activeDepots = depots.filter(d => (d.status ?? '').toUpperCase() === 'ACTIVE').length
  const activeZones  = zones.filter(z => (z.status ?? '').toUpperCase() === 'ACTIVE').length

  const recent = [...fulfillments]
    .sort((a, b) => new Date(b.createdAt ?? b.requestedAt ?? 0).getTime() - new Date(a.createdAt ?? a.requestedAt ?? 0).getTime())
    .slice(0, 8)

  const quickActions: { label: string; desc: string; tab: ManagerTab; icon: string; color: string }[] = [
    { label: 'New Fulfillment', desc: 'Ingest an order through the v1 pipeline', tab: 'fulfillments',
      icon: 'M12 4v16m8-8H4', color: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100' },
    { label: 'Manage Depots',   desc: 'Add or update warehouse hubs', tab: 'operations',
      icon: 'M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z',
      color: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100' },
    { label: 'Service Zones',   desc: 'Create and monitor delivery zones', tab: 'operations',
      icon: 'M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' },
    { label: 'Analytics',       desc: 'KPIs, reports, and PDF exports', tab: 'analytics',
      icon: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z',
      color: 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100' },
    { label: 'Returns',         desc: 'Review and inspect customer returns', tab: 'returns',
      icon: 'M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3',
      color: 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100' },
  ]

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: 'Total Orders',    value: fulfillments.length, sub: 'All fulfillments',     color: 'text-slate-800'   },
          { label: 'In Transit',      value: inTransit,           sub: 'Currently moving',     color: 'text-blue-600'    },
          { label: 'Delivered',       value: delivered,           sub: 'Completed',             color: 'text-emerald-600' },
          { label: 'Delivery Issues', value: failed,               sub: 'Failed deliveries',    color: 'text-red-600'     },
          { label: 'Active Depots',   value: activeDepots,        sub: `of ${depots.length} hubs`,  color: 'text-indigo-600' },
          { label: 'Active Zones',    value: activeZones,         sub: `of ${zones.length} zones`,  color: 'text-violet-600' },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide">{k.label}</p>
            <p className={`text-2xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            <p className="text-slate-400 text-xs mt-0.5">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent fulfillments */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-slate-800 font-semibold text-sm">Recent Fulfillments</h2>
              <p className="text-slate-400 text-xs mt-0.5">Latest 8 orders</p>
            </div>
            <button onClick={() => onTabChange('fulfillments')}
              className="text-blue-600 text-xs font-medium hover:underline underline-offset-2">
              View all →
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-sm">No fulfillments yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Fulfilment ID','Merchant','Status','Service Level','Weight','Created'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map(f => {
                    const fid = f.fulfillmentId ?? f.id
                    const dot = fulfillmentStatusDot(f.status)
                    return (
                      <tr key={fid} className="hover:bg-slate-50 cursor-pointer" onClick={() => onTabChange('fulfillments')}>
                        <td className="px-4 py-2.5 font-mono font-bold text-blue-700 whitespace-nowrap">{fid}</td>
                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                          {merchants.find(m => String(m.merchantId ?? m.id) === String(f.merchantId))?.name ?? (f.merchantId != null ? String(f.merchantId) : '—')}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
                            <span className="text-slate-700 font-medium">{f.status ?? '—'}</span>
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{f.serviceLevel ?? '—'}</td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {f.packageWeightKg != null ? `${f.packageWeightKg} kg` : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                          {(f.createdAt ?? f.requestedAt) ? new Date(f.createdAt ?? f.requestedAt).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick actions + status breakdown */}
        <div className="space-y-3">
          <h2 className="text-slate-700 font-semibold text-sm px-1">Quick Actions</h2>
          {quickActions.map(a => (
            <button key={a.label} onClick={() => onTabChange(a.tab)}
              className={`w-full text-left flex items-center gap-3 px-4 py-3.5 rounded-xl border transition ${a.color}`}>
              <div className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={a.icon} />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">{a.label}</p>
                <p className="text-xs opacity-70 mt-0.5">{a.desc}</p>
              </div>
              <svg className="w-4 h-4 opacity-40 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </button>
          ))}

          {/* Status breakdown */}
          {fulfillments.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-slate-600 text-xs font-semibold mb-3">Fulfillment Status Breakdown</p>
              {[
                { label: 'Delivered',    count: delivered,  bar: 'bg-emerald-500' },
                { label: 'In Transit',   count: inTransit,  bar: 'bg-blue-500'    },
                { label: 'Pending',      count: pending,    bar: 'bg-amber-400'   },
                { label: 'Returns',      count: returnsCount, bar: 'bg-orange-400' },
                { label: 'Issues',       count: failed,     bar: 'bg-red-500'     },
                { label: 'Cancelled',    count: cancelled,  bar: 'bg-slate-400'   },
              ].map(s => (
                <div key={s.label} className="mb-2">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-500">{s.label}</span>
                    <span className="text-slate-700 font-semibold">{s.count}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${s.bar} rounded-full`}
                      style={{ width: `${(s.count / fulfillments.length) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
