// ── Constants ─────────────────────────────────────────────────────────────────
export const VEHICLE_TYPES    = ['VAN', 'TRUCK', 'BIKE', 'REFRIGERATED', 'MINI_TRUCK', 'TEMPO']
export const VEHICLE_STATUSES = ['AVAILABLE', 'IN_TRANSIT', 'MAINTENANCE', 'RETIRED']
export const DRIVER_STATUSES  = ['AVAILABLE', 'ON_ROUTE', 'OFF_DUTY', 'ON_LEAVE']
export const WEEK_DAYS        = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

// ── Status badge helpers ───────────────────────────────────────────────────────
export const driverStatusColor = (s: string) => {
  const m: Record<string, string> = {
    AVAILABLE: 'bg-emerald-100 text-emerald-700',
    ON_ROUTE:  'bg-blue-100 text-blue-700',
    OFF_DUTY:  'bg-slate-100 text-slate-600',
    ON_LEAVE:  'bg-amber-100 text-amber-700',
  }
  return m[s?.toUpperCase()] ?? 'bg-slate-100 text-slate-500'
}

export const vehicleStatusColor = (s: string) => {
  const m: Record<string, string> = {
    AVAILABLE:   'bg-emerald-100 text-emerald-700',
    IN_TRANSIT:  'bg-blue-100 text-blue-700',
    MAINTENANCE: 'bg-amber-100 text-amber-700',
    RETIRED:     'bg-red-100 text-red-600',
  }
  return m[s?.toUpperCase()] ?? 'bg-slate-100 text-slate-500'
}

export const vehicleTypeColor = (t: string) => {
  const m: Record<string, string> = {
    VAN:          'bg-sky-100 text-sky-700',
    TRUCK:        'bg-violet-100 text-violet-700',
    BIKE:         'bg-teal-100 text-teal-700',
    REFRIGERATED: 'bg-cyan-100 text-cyan-700',
    MINI_TRUCK:   'bg-indigo-100 text-indigo-700',
    TEMPO:        'bg-orange-100 text-orange-700',
  }
  return m[t?.toUpperCase()] ?? 'bg-slate-100 text-slate-500'
}

// ── Shared input / table classes ──────────────────────────────────────────────
export const cls      = "w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
export const labelCls = "block text-slate-500 text-xs font-medium mb-1.5"
export const thCls    = "px-4 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap text-left"
export const tdCls    = "px-4 py-3 text-sm"

// ── Close (X) icon ───────────────────────────────────────────────────────────
export const XIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
)
