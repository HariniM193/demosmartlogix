import type { ZoneCheckResult } from '../../../api/services/managerService'

// ── Shared helpers ────────────────────────────────────────────────────────────
export const inp = "w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition"
export const lbl = "block text-slate-600 text-xs font-semibold mb-1.5"

export function parseContact(json: string | null | undefined) {
  try { return JSON.parse(json ?? '{}') } catch { return {} }
}
export function parseBilling(json: string | null | undefined) {
  try { return JSON.parse(json ?? '{}') } catch { return {} }
}

export const CARRIER_OVERRIDES = new Set(['IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CANCELLED'])

export function statusVariant(s: string): string {
  const u = (s ?? '').toUpperCase()
  if (['DELIVERED', 'COMPLETED'].includes(u))                                    return 'success'
  if (['STARTED', 'OPTIMIZED', 'MANUALLY_OPTIMIZED', 'DISPATCHED',
       'IN_TRANSIT', 'CONFIRMED', 'ENROUTE', 'MERCHANT_APPROVED'].includes(u))   return 'info'
  if (['FAILED', 'CANCELLED', 'REJECTED'].includes(u))                           return 'error'
  if (['PENDING_REVIEW', 'RETURNED', 'AWAITING_MERCHANT'].includes(u))           return 'warning'
  return 'pending'
}

export const statusDotCls: Record<string, string> = {
  PENDING:            'bg-amber-400',
  PENDING_REVIEW:     'bg-purple-400',
  AWAITING_MERCHANT:  'bg-orange-400',
  MERCHANT_APPROVED:  'bg-cyan-500',
  REJECTED:           'bg-red-600',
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

export function deriveEffectiveStatus(
  fulfillmentStatus: string | undefined,
  bookings: any[],
  fetchedPod: any,
  fetchedEvents: any[]
): string {
  const overrideBooking = bookings.find(b => CARRIER_OVERRIDES.has((b.status ?? '').toUpperCase()))
  if (overrideBooking) return (overrideBooking.status ?? 'PENDING').toUpperCase()
  if (fetchedPod) return 'DELIVERED'
  if (fetchedEvents.some(ev => (ev.eventType ?? '').toUpperCase() === 'DELIVERED')) return 'DELIVERED'
  // Use most-recent significant event to detect FAILED / retry correctly.
  const SIG_EVENTS = ['FAILED', 'RETURNED', 'OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED']
  const latestSig = [...fetchedEvents]
    .sort((a, b) => new Date(b.timestamp ?? 0).getTime() - new Date(a.timestamp ?? 0).getTime())
    .find(ev => SIG_EVENTS.includes((ev.eventType ?? '').toUpperCase()))
  if (latestSig) {
    const et = (latestSig.eventType ?? '').toUpperCase()
    if (['FAILED', 'RETURNED'].includes(et))                        return 'FAILED'
    if (['OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED'].includes(et))  return 'IN_TRANSIT'
  }
  return (fulfillmentStatus ?? 'PENDING').toUpperCase()
}

export function eventTypeVariant(t: string | undefined): string {
  if (!t) return 'pending'
  const u = t.toUpperCase()
  if (u === 'DELIVERED' || u === 'COMPLETED')                          return 'success'
  if (u === 'FAILED'    || u === 'RETURNED'  || u === 'EXCEPTION')    return 'error'
  if (u === 'ACCEPTED'  || u === 'ASSIGNED'  || u === 'OUT_FOR_DELIVERY') return 'info'
  return 'pending'
}

// ── Tab type ──────────────────────────────────────────────────────────────────
export type MerchantTab = 'overview' | 'submit' | 'stock-review' | 'track' | 'settlements' | 'manage'

// ── KPI Card ──────────────────────────────────────────────────────────────────
export function KpiCard({ label, value, sub, color, icon }: {
  label: string; value: number | string; sub: string; color: string; icon: string
}) {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide">{label}</p>
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-base ${color} bg-opacity-10`}
          style={{ backgroundColor: 'currentColor' }}>
          <span className="relative z-10" style={{ color: 'inherit', fontSize: '16px' }}>{icon}</span>
        </span>
      </div>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      <p className="text-slate-400 text-xs mt-1">{sub}</p>
    </div>
  )
}

// ── Zone Badge ────────────────────────────────────────────────────────────────
export function ZoneBadge({ result, checking }: { result: ZoneCheckResult | null; checking: boolean }) {
  if (checking) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
        <div className="w-3.5 h-3.5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin shrink-0" />
        <p className="text-slate-500 text-xs">Checking zone coverage…</p>
      </div>
    )
  }
  if (!result) return null
  const cfg: Record<string, { bg: string; border: string; text: string; dot: string }> = {
    IN_ZONE:           { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500' },
    OUT_OF_ZONE:       { bg: 'bg-red-50',     border: 'border-red-200',     text: 'text-red-700',     dot: 'bg-red-500'     },
    CAPACITY_EXCEEDED: { bg: 'bg-amber-50',   border: 'border-amber-200',   text: 'text-amber-700',   dot: 'bg-amber-500'   },
    INACTIVE_ZONE:     { bg: 'bg-slate-50',   border: 'border-slate-200',   text: 'text-slate-600',   dot: 'bg-slate-400'   },
  }
  const c = cfg[result.outcomeCode] ?? cfg.OUT_OF_ZONE
  const title =
    result.outcomeCode === 'IN_ZONE'             ? `In Zone — ${result.zoneName ?? result.zoneId}`
    : result.outcomeCode === 'OUT_OF_ZONE'       ? 'Out of Service Area'
    : result.outcomeCode === 'CAPACITY_EXCEEDED' ? `Capacity Exceeded — ${result.zoneName ?? result.zoneId}`
    : `Inactive Zone — ${result.zoneName ?? result.zoneId}`
  return (
    <div className={`flex items-start gap-2.5 px-3 py-2.5 rounded-lg border ${c.bg} ${c.border}`}>
      <span className={`w-2 h-2 rounded-full ${c.dot} mt-1 shrink-0`} />
      <div className="flex-1 min-w-0">
        <p className={`text-xs font-semibold ${c.text}`}>{title}</p>
        <p className={`text-[11px] mt-0.5 ${c.text} opacity-80`}>{result.message}</p>
        {result.availableServiceLevels?.length > 0 && (
          <p className={`text-[11px] mt-0.5 ${c.text} opacity-70`}>
            Available levels: {result.availableServiceLevels.join(', ')}
            {result.maxWeightKg != null && ` · Max weight: ${result.maxWeightKg} kg`}
          </p>
        )}
        {result.remainingCapacity != null && result.remainingCapacity > 0 && (
          <p className={`text-[11px] mt-0.5 ${c.text} opacity-70`}>
            Remaining capacity: {result.remainingCapacity} slots
          </p>
        )}
      </div>
    </div>
  )
}
