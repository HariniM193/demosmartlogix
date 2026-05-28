interface StatusPillProps {
  status?: string
  label?: string
  dot?: boolean
  className?: string
}

const VARIANTS: Record<string, string> = {
  success:  'bg-emerald-100 text-emerald-700 border border-emerald-200',
  warning:  'bg-amber-50 text-amber-700 border border-amber-200',
  error:    'bg-red-100 text-red-700 border border-red-200',
  info:     'bg-blue-100 text-blue-700 border border-blue-200',
  pending:  'bg-slate-100 text-slate-600 border border-slate-200',
  active:   'bg-slate-800 text-white',
  inactive: 'bg-slate-200 text-slate-500',
}

const DOTS: Record<string, string> = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-400',
  error:   'bg-red-500',
  info:    'bg-blue-500',
  pending: 'bg-slate-400',
  active:  'bg-emerald-400',
  inactive:'bg-slate-400',
}

export default function StatusPill({ status = 'pending', label, dot = true, className = '' }: StatusPillProps) {
  const variant = VARIANTS[status] ?? VARIANTS.pending
  const dotColor = DOTS[status] ?? DOTS.pending
  const text = label ?? status.charAt(0).toUpperCase() + status.slice(1)

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${variant} ${className}`}>
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />}
      {text}
    </span>
  )
}
