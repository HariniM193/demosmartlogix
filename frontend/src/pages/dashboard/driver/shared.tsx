export type DriverTab = 'route' | 'tracking' | 'exceptions' | 'pod'

export const DLQ_THRESHOLD = 3

// ── FNV-1a hash — turns a file name + size + timestamp into a hex digest ─────
export function fnvHash(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

export const stopVariant = (s: string | undefined): string => {
  const u = s?.toUpperCase()
  if (u === 'COMPLETED')   return 'success'
  if (u === 'IN_PROGRESS') return 'info'
  if (u === 'FAILED')      return 'error'
  return 'pending'
}

export const manifestVariant = (s: string | undefined): string => {
  const map: Record<string, string> = {
    IN_TRANSIT: 'info', DISPATCHED: 'info', STARTED: 'info',
    COMPLETED: 'success', CANCELLED: 'error', PENDING: 'pending', GENERATED: 'pending',
  }
  return map[s?.toUpperCase() ?? ''] ?? 'pending'
}

export const EVENT_TYPES = [
  'ACCEPTED', 'ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'RETURNED',
]

export const eventTypeColor = (t: string): string => {
  const map: Record<string, string> = {
    ACCEPTED:         'bg-blue-100 text-blue-700 border-blue-200',
    ASSIGNED:         'bg-indigo-100 text-indigo-700 border-indigo-200',
    OUT_FOR_DELIVERY: 'bg-teal-100 text-teal-700 border-teal-200',
    DELIVERED:        'bg-emerald-100 text-emerald-700 border-emerald-200',
    FAILED:           'bg-red-100 text-red-700 border-red-200',
    RETURNED:         'bg-amber-100 text-amber-700 border-amber-200',
  }
  return map[t?.toUpperCase() ?? ''] ?? 'bg-slate-100 text-slate-600 border-slate-200'
}

export const SpinIcon = () => (
  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
)

export const XIcon = ({ cls = 'w-5 h-5' }: { cls?: string }) => (
  <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
)

export const CheckIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
)

export const fieldCls = "w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent"
