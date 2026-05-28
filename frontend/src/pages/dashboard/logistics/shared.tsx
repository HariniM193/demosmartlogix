// ── Shared input / label classes ──────────────────────────────────────────────
export const inp = 'w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition'
export const lbl = 'block text-xs font-semibold text-slate-600 mb-1.5'

// ── Tab type ───────────────────────────────────────────────────────────────────
export type ManagerTab = 'overview' | 'fulfillments' | 'operations' | 'fleet' | 'analytics' | 'exceptions' | 'returns'

// ── Fulfillment status helpers ─────────────────────────────────────────────────
export const STATUS_RANK: Record<string, number> = {
  COMPLETED: 5, DELIVERED: 4, IN_TRANSIT: 3, CONFIRMED: 2, BOOKED: 2, CANCELLED: 1,
  PENDING: 0, AWAITING_MERCHANT: 0, MERCHANT_APPROVED: 0, REJECTED: 0,
}

export function mergeBookingStatus(fulfillments: any[], bookings: any[]): any[] {
  const map: Record<string, any> = {}
  for (const b of bookings) {
    const fid = b.fulfillmentId; if (!fid) continue
    const ex = map[fid]
    if (!ex || (STATUS_RANK[(b.status ?? '').toUpperCase()] ?? 0) > (STATUS_RANK[(ex.status ?? '').toUpperCase()] ?? 0))
      map[fid] = b
  }
  return fulfillments.map(f => {
    const b = map[f.fulfillmentId ?? f.id]
    if (!b) return f
    const bRank = STATUS_RANK[(b.status ?? '').toUpperCase()] ?? 0
    const fRank = STATUS_RANK[(f.status ?? '').toUpperCase()] ?? 0
    return bRank > fRank ? { ...f, status: b.status, _cb: b } : { ...f, _cb: b }
  })
}

export function fulfillmentStatusVariant(s: string): string {
  const u = (s ?? '').toUpperCase()
  if (['DELIVERED', 'COMPLETED'].includes(u))                    return 'success'
  if (['IN_TRANSIT', 'CONFIRMED', 'BOOKED',
       'MERCHANT_APPROVED'].includes(u))                         return 'info'
  if (['CANCELLED', 'REJECTED', 'FAILED'].includes(u))            return 'error'
  if (['PENDING_REVIEW', 'REVIEW', 'AWAITING_MERCHANT'].includes(u)) return 'warning'
  return 'pending'
}

export function fulfillmentStatusDot(s: string): string {
  const u = (s ?? '').toUpperCase()
  if (['DELIVERED', 'COMPLETED'].includes(u))   return 'bg-emerald-500'
  if (['IN_TRANSIT'].includes(u))               return 'bg-blue-500'
  if (['CONFIRMED', 'BOOKED'].includes(u))      return 'bg-indigo-400'
  if (['MERCHANT_APPROVED'].includes(u))        return 'bg-cyan-500'
  if (['CANCELLED', 'REJECTED', 'FAILED'].includes(u))  return 'bg-red-500'
  if (['AWAITING_MERCHANT'].includes(u))        return 'bg-orange-400'
  if (['PENDING_REVIEW', 'REVIEW'].includes(u)) return 'bg-amber-500'
  return 'bg-slate-400'
}

// ── Modal scaffold ─────────────────────────────────────────────────────────────
export function XBtn({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="text-slate-400 hover:text-slate-600 transition">
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  )
}

export function ModalShell({ title, sub, onClose, children, wide }: {
  title: string; sub?: string; onClose: () => void; children: React.ReactNode; wide?: boolean
}) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[92vh] flex flex-col`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <div>
            <h3 className="font-semibold text-slate-800">{title}</h3>
            {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
          </div>
          <XBtn onClick={onClose} />
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-4">{children}</div>
      </div>
    </div>
  )
}

export function DeleteConfirm({ label, onCancel, onConfirm, deleting }: {
  label: string; onCancel: () => void; onConfirm: () => void; deleting: boolean
}) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
            <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-slate-800 text-sm">Delete {label}?</p>
            <p className="text-xs text-slate-500 mt-0.5">This action cannot be undone.</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} disabled={deleting}
            className="flex-1 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 disabled:opacity-50">Cancel</button>
          <button onClick={onConfirm} disabled={deleting}
            className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium disabled:opacity-50">
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── KPI card ───────────────────────────────────────────────────────────────────
export function KpiCard({ label, value, sub, color }: { label: string; value: number | string; sub: string; color: string }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
      <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide">{label}</p>
      <p className={`text-3xl font-bold mt-1.5 ${color}`}>{value}</p>
      <p className="text-slate-400 text-xs mt-1">{sub}</p>
    </div>
  )
}
