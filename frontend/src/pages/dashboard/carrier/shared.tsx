export const inp = 'w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-violet-400 transition'
export const lbl = 'block text-xs font-semibold text-slate-600 mb-1.5'

export const BOOKING_STATUSES = ['CONFIRMED', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CANCELLED']

export type CarrierTab = 'overview' | 'manifests' | 'events' | 'invoices' | 'admin'

export function bookingStatusVariant(s: string): string {
  const u = (s ?? '').toUpperCase()
  if (['DELIVERED', 'COMPLETED'].includes(u)) return 'success'
  if (['IN_TRANSIT', 'CONFIRMED', 'BOOKED'].includes(u)) return 'info'
  if (['CANCELLED'].includes(u)) return 'error'
  return 'pending'
}

export function bookingStatusDot(s: string): string {
  const u = (s ?? '').toUpperCase()
  if (['DELIVERED', 'COMPLETED'].includes(u)) return 'bg-emerald-500'
  if (['IN_TRANSIT'].includes(u))             return 'bg-blue-500'
  if (['CONFIRMED', 'BOOKED'].includes(u))    return 'bg-indigo-400'
  if (['CANCELLED'].includes(u))              return 'bg-red-400'
  return 'bg-amber-400'
}

export function manifestStatusVariant(s: string): string {
  const u = (s ?? '').toUpperCase()
  if (['COMPLETED', 'DELIVERED'].includes(u))              return 'success'
  if (['DISPATCHED', 'STARTED', 'IN_TRANSIT'].includes(u)) return 'info'
  if (['CANCELLED'].includes(u))                           return 'error'
  if (['OPTIMIZED', 'MANUALLY_OPTIMIZED'].includes(u))     return 'active'
  return 'pending'
}

export function settlementStatusCls(s: string): string {
  const u = (s ?? '').toUpperCase()
  if (['SETTLED', 'PAID'].includes(u))   return 'bg-emerald-100 text-emerald-700 border-emerald-200'
  if (u === 'PENDING')                   return 'bg-amber-100 text-amber-700 border-amber-200'
  if (u === 'DISPUTED')                  return 'bg-red-100 text-red-700 border-red-200'
  return 'bg-slate-100 text-slate-600 border-slate-200'
}

/** Renders a JSON object as readable key:value chips */
export function JsonChips({ value, accent = 'slate' }: { value: any; accent?: 'slate' | 'blue' }) {
  let obj: Record<string, any> = {}
  try { obj = typeof value === 'string' ? JSON.parse(value) : (value ?? {}) } catch { /* ignore */ }
  const entries = Object.entries(obj).filter(([, v]) => v !== null && v !== undefined && v !== '')
  if (entries.length === 0) return <span className="text-slate-300 italic text-xs">—</span>
  const chip = accent === 'blue'
    ? 'px-1.5 py-0.5 rounded bg-blue-50 border border-blue-100 text-[10px] font-mono text-blue-700'
    : 'px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-mono text-slate-600'
  return (
    <div className="flex flex-wrap gap-1">
      {entries.map(([k, v]) => (
        <span key={k} className={chip}>{k}: <span className="font-semibold">{String(v)}</span></span>
      ))}
    </div>
  )
}

export function XBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="text-slate-400 hover:text-slate-600 transition">
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  )
}

export function ModalShell({ title, sub, onClose, children }: {
  title: string; sub?: string; onClose: () => void; children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <div>
            <h3 className="font-semibold text-slate-800">{title}</h3>
            {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
          </div>
          <XBtn onClick={onClose} />
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">{children}</div>
      </div>
    </div>
  )
}

export function KpiCard({ label, value, sub, color }: {
  label: string; value: number | string; sub: string; color: string
}) {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
      <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide">{label}</p>
      <p className={`text-3xl font-bold mt-1.5 ${color}`}>{value}</p>
      <p className="text-slate-400 text-xs mt-1">{sub}</p>
    </div>
  )
}
