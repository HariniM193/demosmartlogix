import { MerchantTab, statusDotCls } from './shared'

export default function OverviewTab({ fulfillments, bookings, onTabChange }: {
  fulfillments: any[]; bookings: any[]; onTabChange: (t: MerchantTab) => void
}) {
  const total     = fulfillments.length
  const inTransit = fulfillments.filter(f => ['IN_TRANSIT','DISPATCHED','ENROUTE','CONFIRMED','STARTED','OPTIMIZED','MANUALLY_OPTIMIZED'].includes((f.status ?? '').toUpperCase())).length
  const delivered = fulfillments.filter(f => ['DELIVERED','COMPLETED'].includes((f.status ?? '').toUpperCase())).length
  const pending   = fulfillments.filter(f => ['PENDING','PENDING_REVIEW'].includes((f.status ?? '').toUpperCase())).length
  const failed    = fulfillments.filter(f => ['FAILED','CANCELLED'].includes((f.status ?? '').toUpperCase())).length

  const totalBilled = bookings.reduce((sum, b) => sum + (Number(b.feeAmount) || 0), 0)

  const recent = [...fulfillments]
    .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    .slice(0, 8)

  const quickActions: { label: string; desc: string; tab: MerchantTab; icon: string; color: string }[] = [
    // { label: 'Submit New Order',    desc: 'Create a single shipment',  tab: 'submit',      icon: 'M12 4v16m8-8H4',                                                                                                       color: 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100' },
    { label: 'Bulk CSV Import',     desc: 'Upload multiple orders',    tab: 'submit',      icon: 'M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5',            color: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100' },
    { label: 'Track Shipments',     desc: 'View live delivery status', tab: 'track',       icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7', color: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100' },
    // { label: 'View Settlements',    desc: 'Reconcile carrier invoices',tab: 'settlements', icon: 'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z', color: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' },
  ]

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Orders',  value: total,       sub: 'All time',          color: 'text-slate-800',   icon: '📦' },
          { label: 'In Transit',    value: inTransit,   sub: 'Currently moving',  color: 'text-blue-600',    icon: '🚚' },
          { label: 'Delivered',     value: delivered,   sub: 'Successfully done', color: 'text-emerald-600', icon: '✅' },
          { label: 'Pending',       value: pending,     sub: 'Awaiting dispatch', color: 'text-amber-600',   icon: '⏳' },
          { label: 'Total Billed',  value: `₹${totalBilled.toFixed(2)}`, sub: 'Carrier fees',  color: 'text-violet-600',  icon: '💳' },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide">{k.label}</p>
              <span className="text-base">{k.icon}</span>
            </div>
            <p className={`text-2xl font-bold ${k.color}`}>{k.value}</p>
            <p className="text-slate-400 text-xs mt-0.5">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent orders */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-slate-800 font-semibold text-sm">Recent Orders</h2>
              <p className="text-slate-400 text-xs mt-0.5">Latest 8 fulfilments</p>
            </div>
            <button onClick={() => onTabChange('track')}
              className="text-teal-600 text-xs font-medium hover:underline underline-offset-2">
              View all →
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-slate-400 text-sm">No orders yet.</p>
              <button onClick={() => onTabChange('submit')}
                className="mt-2 text-teal-600 text-xs underline underline-offset-2">Submit your first order</button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Fulfilment ID', 'Order ID', 'Status', 'Created'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map(f => {
                    const dot = statusDotCls[(f.status ?? '').toUpperCase()] ?? 'bg-slate-400'
                    return (
                      <tr key={f.fulfillmentId} className="hover:bg-slate-50 cursor-pointer"
                        onClick={() => onTabChange('track')}>
                        <td className="px-4 py-2.5 font-mono font-bold text-teal-700 whitespace-nowrap">{f.fulfillmentId}</td>
                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{f.orderId ?? '—'}</td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
                            <span className="text-slate-700 font-medium">{f.status ?? '—'}</span>
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                          {f.createdAt ? new Date(f.createdAt).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick actions */}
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

          {/* Status breakdown pill bar */}
          {total > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 mt-2">
              <p className="text-slate-600 text-xs font-semibold mb-3">Order Status Breakdown</p>
              <div className="space-y-2">
                {[
                  { label: 'Delivered',  count: delivered,  bar: 'bg-emerald-500' },
                  { label: 'In Transit', count: inTransit,  bar: 'bg-blue-500'    },
                  { label: 'Pending',    count: pending,    bar: 'bg-amber-400'   },
                  { label: 'Failed',     count: failed,     bar: 'bg-red-400'     },
                ].map(s => (
                  <div key={s.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-500">{s.label}</span>
                      <span className="text-slate-700 font-semibold">{s.count}</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${s.bar} rounded-full transition-all`}
                        style={{ width: total > 0 ? `${(s.count / total) * 100}%` : '0%' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
