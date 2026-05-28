import { FinanceTab, fmt, settlementVariant, rowBorder, bookingStatusColor } from './shared'

export default function OverviewTab({
  rows, bookings, returns_, disputedCount, pendingCount, onTabChange,
}: {
  rows: any[]; bookings: any[]; returns_: any[]; disputedCount: number; pendingCount: number;
  onTabChange: (t: FinanceTab) => void;
}) {
  const totals = rows.reduce((acc, { settlement: s }) => ({
    gross: acc.gross + Number(s.grossBilled ?? 0),
    net:   acc.net   + Number(s.netPayable  ?? 0),
  }), { gross: 0, net: 0 })

  const totalBookingFees = bookings.reduce((a, b) => a + Number(b.feeAmount ?? 0), 0)
  const recentSettlements = [...rows].slice(-5).reverse()
  const recentBookings    = [...bookings].slice(-5).reverse()

  const kpis = [
    { label: 'Gross Billed',       value: fmt(totals.gross),    sub: 'All settlements',       dot: 'bg-teal-500',    alert: false },
    { label: 'Net Payable',        value: fmt(totals.net),      sub: 'After fees & comms',    dot: 'bg-emerald-500', alert: false },
    { label: 'Pending',            value: pendingCount,         sub: 'Awaiting action',       dot: 'bg-amber-500',   alert: pendingCount > 0 },
    { label: 'Disputed',           value: disputedCount,        sub: 'Need attention',        dot: 'bg-red-500',     alert: disputedCount > 0 },
    { label: 'Total Booking Fees', value: fmt(totalBookingFees),sub: `${bookings.length} bookings`, dot: 'bg-blue-500', alert: false },
    { label: 'Returns',            value: returns_.length,      sub: 'Total logged',          dot: 'bg-purple-500',  alert: false },
  ]

  return (
    <div className="space-y-6">
      {/* KPI grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map(k => (
          <div key={k.label} className={`bg-white rounded-xl p-5 border shadow-sm ${k.alert ? 'border-red-200' : 'border-slate-200'}`}>
            <div className={`w-2 h-2 rounded-full ${k.dot} mb-1`} />
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{k.label}</p>
            <p className={`text-2xl font-bold mt-1 ${k.alert ? 'text-red-600' : 'text-slate-900'}`}>{k.value}</p>
            <p className="text-slate-400 text-xs mt-1">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Dispute alert */}
      {disputedCount > 0 && (
        <div className="flex items-start gap-3 px-5 py-4 rounded-xl bg-red-50 border border-red-200">
          <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
          <div>
            <p className="text-red-700 font-semibold text-sm">Settlement Discrepancies Detected</p>
            <p className="text-red-600 text-xs mt-0.5">
              {disputedCount} settlement{disputedCount > 1 ? 's are' : ' is'} flagged. Review in the Settlements tab.
            </p>
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {([
          { label: 'Manage Settlements', icon: '💳', tab: 'settlements' as FinanceTab, desc: 'View, reconcile & generate' },
          { label: 'Carrier Bookings',   icon: '📦', tab: 'bookings'    as FinanceTab, desc: 'Update delivery statuses' },
          { label: 'Returns & Refunds',  icon: '↩️',  tab: 'returns'     as FinanceTab, desc: 'Inspect return dispositions' },
          { label: 'Reports & Audit',    icon: '📊', tab: 'reports'     as FinanceTab, desc: 'Export PDFs & audit packages' },
        ] as const).map(a => (
          <button key={a.tab} onClick={() => onTabChange(a.tab)}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 text-left hover:border-teal-300 hover:shadow-md transition group">
            <span className="text-2xl block mb-2">{a.icon}</span>
            <p className="text-slate-800 font-semibold text-sm group-hover:text-teal-700 transition">{a.label}</p>
            <p className="text-slate-400 text-xs mt-0.5">{a.desc}</p>
          </button>
        ))}
      </div>

      {/* Recent records */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent settlements */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-slate-800 font-semibold text-sm">Recent Settlements</h3>
            <button onClick={() => onTabChange('settlements')} className="text-teal-600 text-xs font-medium hover:underline">View all →</button>
          </div>
          {recentSettlements.length === 0 ? (
            <p className="px-5 py-6 text-slate-400 text-xs text-center">No settlements yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentSettlements.map(({ carrier: c, settlement: s }) => (
                <div key={s.settleId} className={`px-5 py-3 flex items-center gap-3 ${rowBorder(s.status)}`}>
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-800 text-xs font-medium truncate">{c?.name ?? s.carrierId}</p>
                    <p className="text-slate-400 text-xs">#{s.settleId}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-slate-900 text-xs font-semibold">{fmt(s.netPayable)}</p>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full border font-medium
                      ${settlementVariant(s.status) === 'success' ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : settlementVariant(s.status) === 'error' ? 'text-red-700 bg-red-50 border-red-200'
                        : 'text-amber-700 bg-amber-50 border-amber-200'}`}>{s.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent bookings */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-slate-800 font-semibold text-sm">Recent Bookings</h3>
            <button onClick={() => onTabChange('bookings')} className="text-teal-600 text-xs font-medium hover:underline">View all →</button>
          </div>
          {recentBookings.length === 0 ? (
            <p className="px-5 py-6 text-slate-400 text-xs text-center">No bookings yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentBookings.map((b: any) => (
                <div key={b.carrierBookingId ?? b.bookingId} className="px-5 py-3 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-800 text-xs font-medium truncate">Booking #{b.carrierBookingId ?? b.bookingId}</p>
                    <p className="text-slate-400 text-xs">Fulfillment: {b.fulfillmentId ?? '—'}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-slate-900 text-xs font-semibold">{fmt(b.feeAmount)}</p>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full border font-medium ${bookingStatusColor(b.status ?? '')}`}>{b.status ?? '—'}</span>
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
