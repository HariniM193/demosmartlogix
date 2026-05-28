export type FinanceTab = 'overview' | 'settlements' | 'bookings' | 'returns' | 'reports'

export const fmt = (n: any): string => {
  if (n == null) return '—'
  return `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export const settlementVariant = (s: string | undefined): string => {
  if (!s) return 'pending'
  const u = s.toUpperCase()
  if (u === 'VALIDATED' || u === 'PAID') return 'success'
  if (u === 'DISCREPANCY' || u === 'DISPUTED') return 'error'
  return 'pending'
}

export const rowBorder = (status: string | undefined): string => {
  if (!status) return 'border-l-2 border-l-slate-200'
  const u = status.toUpperCase()
  if (u === 'PAID' || u === 'VALIDATED') return 'border-l-2 border-l-emerald-400'
  if (u === 'DISCREPANCY' || u === 'DISPUTED') return 'border-l-2 border-l-red-400'
  if (u === 'PENDING') return 'border-l-2 border-l-amber-400'
  return 'border-l-2 border-l-slate-200'
}

export const bookingStatusColor = (s: string): string => {
  const map: Record<string, string> = {
    COMPLETED:  'text-emerald-700 bg-emerald-50 border-emerald-200',
    DELIVERED:  'text-emerald-700 bg-emerald-50 border-emerald-200',
    IN_TRANSIT: 'text-blue-700 bg-blue-50 border-blue-200',
    PENDING:    'text-amber-700 bg-amber-50 border-amber-200',
    CANCELLED:  'text-red-700 bg-red-50 border-red-200',
  }
  return map[s?.toUpperCase() ?? ''] ?? 'text-slate-600 bg-slate-50 border-slate-200'
}

export const returnStatusColor = (s: string): string => {
  const map: Record<string, string> = {
    REFUNDED:  'text-emerald-700 bg-emerald-50 border-emerald-200',
    RESTOCKED: 'text-blue-700 bg-blue-50 border-blue-200',
    INSPECTED: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    SCRAPPED:  'text-red-700 bg-red-50 border-red-200',
    PENDING:   'text-amber-700 bg-amber-50 border-amber-200',
    REQUESTED: 'text-slate-600 bg-slate-50 border-slate-200',
  }
  return map[s?.toUpperCase() ?? ''] ?? 'text-slate-600 bg-slate-50 border-slate-200'
}
