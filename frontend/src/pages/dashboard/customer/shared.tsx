export const inp = "w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400 focus:border-pink-400 transition"
export const lbl = "block text-slate-600 text-xs font-semibold mb-1.5"

export function statusVariant(s: string): string {
  const u = (s ?? '').toUpperCase()
  if (['DELIVERED', 'COMPLETED'].includes(u))                               return 'success'
  if (['STARTED', 'OPTIMIZED', 'MANUALLY_OPTIMIZED', 'DISPATCHED',
       'IN_TRANSIT', 'CONFIRMED', 'ENROUTE'].includes(u))                   return 'info'
  if (['FAILED', 'CANCELLED'].includes(u))                                  return 'error'
  if (['PENDING_REVIEW', 'RETURNED'].includes(u))                           return 'warning'
  return 'pending'
}

export const statusDotCls: Record<string, string> = {
  PENDING:            'bg-amber-400',
  PENDING_REVIEW:     'bg-purple-400',
  STARTED:            'bg-cyan-400',
  OPTIMIZED:          'bg-sky-500',
  MANUALLY_OPTIMIZED: 'bg-sky-500',
  DISPATCHED:         'bg-blue-500',
  IN_TRANSIT:         'bg-blue-500',
  ENROUTE:            'bg-blue-500',
  CONFIRMED:          'bg-blue-400',
  DELIVERED:          'bg-emerald-500',
  COMPLETED:          'bg-emerald-600',
  FAILED:             'bg-red-500',
  CANCELLED:          'bg-red-400',
  RETURNED:           'bg-orange-400',
}

export function statusReadable(s: string): string {
  const map: Record<string, string> = {
    PENDING:            'Pending',
    PENDING_REVIEW:     'Under Review',
    STARTED:            'Preparing',
    OPTIMIZED:          'Route Optimized',
    MANUALLY_OPTIMIZED: 'Route Ready',
    DISPATCHED:         'Dispatched',
    IN_TRANSIT:         'On the Way',
    ENROUTE:            'En Route',
    CONFIRMED:          'Confirmed',
    DELIVERED:          'Delivered',
    COMPLETED:          'Completed',
    FAILED:             'Delivery Failed',
    CANCELLED:          'Cancelled',
    RETURNED:           'Returned',
  }
  return map[(s ?? '').toUpperCase()] ?? s ?? '—'
}

export function eventTypeVariant(t: string | undefined): string {
  if (!t) return 'pending'
  const tl = t.toUpperCase()
  if (tl === 'DELIVERED' || tl === 'COMPLETED')                          return 'success'
  if (tl === 'FAILED'    || tl === 'RETURNED'  || tl === 'EXCEPTION')    return 'error'
  if (tl === 'ACCEPTED'  || tl === 'ASSIGNED'  || tl === 'OUT_FOR_DELIVERY') return 'info'
  return 'pending'
}

export function KpiCard({ label, value, sub, color, icon }: {
  label: string; value: number | string; sub: string; color: string; icon: string
}) {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wide">{label}</p>
          <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
          <p className="text-slate-400 text-xs mt-1">{sub}</p>
        </div>
        <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
          </svg>
        </div>
      </div>
    </div>
  )
}
