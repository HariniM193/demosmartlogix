import StatusPill from '../../../components/StatusPill'
import { statusVariant, statusReadable, statusDotCls } from './shared'

export default function OverviewTab({ orders, loading, onTrack }: {
  orders: any[]; loading: boolean; onTrack: () => void
}) {
  const recent = orders.slice(0, 5)

  return (
    <div className="space-y-6">
      {/* Recent orders */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">Recent Orders</h2>
            <p className="text-slate-400 text-xs mt-0.5">Your 5 most recent shipments</p>
          </div>
          <button onClick={onTrack}
            className="text-pink-600 text-xs font-semibold hover:text-pink-700 transition">
            View All →
          </button>
        </div>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-5 h-5 border-2 border-slate-300 border-t-pink-500 rounded-full animate-spin" />
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center py-12 gap-3 text-center px-6">
            <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
            </svg>
            <p className="text-slate-500 text-sm font-medium">No orders yet</p>
            <p className="text-slate-400 text-xs max-w-xs">Use the "Place Order" tab to place your first order.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map(o => {
              const dot = statusDotCls[(o.status ?? '').toUpperCase()] ?? 'bg-slate-400'
              return (
                <div key={o.fulfillmentId} className="px-6 py-3.5 flex items-center gap-4">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-sm font-bold text-slate-800">{o.fulfillmentId}</p>
                    {o.productName && (
                      <p className="text-slate-700 text-xs font-medium mt-0.5 truncate">{o.productName}</p>
                    )}
                    <p className="text-slate-400 text-xs mt-0.5 truncate">{o.deliveryAddress ?? '—'}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <StatusPill status={statusVariant(o.status)} label={statusReadable(o.status)} />
                    <p className="text-slate-400 text-[10px] mt-1">
                      {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '—'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Quick action tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            title: 'Place an Order',
            desc: 'Submit a new delivery request',
            icon: 'M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5',
            color: 'from-pink-500 to-rose-600',
          },
          {
            title: 'Track Delivery',
            desc: 'Check your shipment status and timeline',
            icon: 'M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm4.5 0c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z',
            color: 'from-blue-500 to-indigo-600',
          },
          {
            title: 'Request Return',
            desc: 'Return a delivered item',
            icon: 'M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3',
            color: 'from-orange-500 to-rose-600',
          },
        ].map(tile => (
          <div key={tile.title}
            className={`rounded-xl p-5 bg-gradient-to-br ${tile.color} text-white shadow-sm`}>
            <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center mb-3">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d={tile.icon} />
              </svg>
            </div>
            <p className="text-white font-semibold text-sm">{tile.title}</p>
            <p className="text-white/70 text-xs mt-0.5">{tile.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
