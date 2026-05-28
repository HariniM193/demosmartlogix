import { KpiCard, bookingStatusDot, CarrierTab } from './shared'

export default function OverviewTab({ bookings, manifests, onTabChange }: {
  bookings: any[]; manifests: any[]; onTabChange: (t: CarrierTab) => void
}) {
  const inTransit   = bookings.filter(b => (b.status ?? '').toUpperCase() === 'IN_TRANSIT').length
  const delivered   = bookings.filter(b => ['DELIVERED','COMPLETED'].includes((b.status ?? '').toUpperCase())).length
  const active      = bookings.filter(b => !['CANCELLED','COMPLETED','DELIVERED'].includes((b.status ?? '').toUpperCase())).length
  const totalBilled = bookings.reduce((s, b) => s + (Number(b.feeAmount) || 0), 0)

  const activeManifests = manifests.filter(m =>
    ['DISPATCHED','STARTED','IN_TRANSIT','OPTIMIZED'].includes((m.status ?? '').toUpperCase())
  ).length

  const recent = [...bookings]
    .sort((a, b) => new Date(b.bookedAt ?? b.createdAt ?? 0).getTime() - new Date(a.bookedAt ?? a.createdAt ?? 0).getTime())
    .slice(0, 8)

  const quickActions: { label: string; desc: string; tab: CarrierTab; icon: string; color: string }[] = [
    { label: 'View Manifests',    desc: 'See assigned shipment manifests',        tab: 'manifests', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',    color: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100' },
    { label: 'Update Delivery',   desc: 'Record events and status updates',       tab: 'events',    icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7', color: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100' },
    { label: 'Submit Invoice',    desc: 'Generate and submit fee settlements',    tab: 'invoices',  icon: 'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z', color: 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100' },
  ]

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Active Bookings',  value: active,           sub: 'Not yet completed',   color: 'text-slate-800'   },
          { label: 'In Transit',       value: inTransit,        sub: 'Currently moving',    color: 'text-blue-600'    },
          { label: 'Delivered',        value: delivered,        sub: 'Completed deliveries', color: 'text-emerald-600' },
          { label: 'Active Manifests', value: activeManifests,  sub: 'In progress',         color: 'text-indigo-600'  },
          { label: 'Total Billed',     value: `₹${totalBilled.toFixed(2)}`, sub: 'Sum of carrier fees', color: 'text-violet-600' },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide">{k.label}</p>
            <p className={`text-2xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            <p className="text-slate-400 text-xs mt-0.5">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent bookings */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-slate-800 font-semibold text-sm">Recent Bookings</h2>
              <p className="text-slate-400 text-xs mt-0.5">Latest 8 carrier assignments</p>
            </div>
            <button onClick={() => onTabChange('events')}
              className="text-violet-600 text-xs font-medium hover:underline underline-offset-2">
              Update events →
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">No bookings yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Fulfilment ID','Carrier','Status','Fee','Booked At'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map(b => {
                    const dot = bookingStatusDot(b.status)
                    return (
                      <tr key={b.carrierBookingId ?? b.id} className="hover:bg-slate-50 cursor-pointer"
                        onClick={() => onTabChange('events')}>
                        <td className="px-4 py-2.5 font-mono font-bold text-violet-700 whitespace-nowrap">{b.fulfillmentId}</td>
                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{b.carrierId ?? '—'}</td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
                            <span className="text-slate-700 font-medium">{b.status ?? '—'}</span>
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-700 font-semibold whitespace-nowrap">
                          {b.feeAmount != null ? `${b.currency ?? ''} ${Number(b.feeAmount).toFixed(2)}` : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                          {b.bookedAt ? new Date(b.bookedAt).toLocaleDateString() : '—'}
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

          {/* Booking status breakdown */}
          {bookings.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-slate-600 text-xs font-semibold mb-3">Booking Status Breakdown</p>
              <div className="space-y-2">
                {[
                  { label: 'Delivered',  count: delivered, bar: 'bg-emerald-500' },
                  { label: 'In Transit', count: inTransit, bar: 'bg-blue-500'    },
                  { label: 'Active',     count: active - inTransit, bar: 'bg-violet-400' },
                  { label: 'Cancelled',  count: bookings.filter(b => (b.status ?? '').toUpperCase() === 'CANCELLED').length, bar: 'bg-red-400' },
                ].map(s => (
                  <div key={s.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-500">{s.label}</span>
                      <span className="text-slate-700 font-semibold">{s.count}</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${s.bar} rounded-full transition-all`}
                        style={{ width: bookings.length > 0 ? `${(s.count / bookings.length) * 100}%` : '0%' }} />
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
