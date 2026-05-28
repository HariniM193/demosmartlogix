/**
 * SectionLocked — shown inside a card/section body when the API
 * returns 403 for that section. Looks intentional, not broken.
 */
interface SectionLockedProps {
  label?: string
}

export default function SectionLocked({ label }: SectionLockedProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-center select-none">
      <div className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center shadow-inner">
        <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
        </svg>
      </div>
      <div>
        <p className="text-slate-600 text-sm font-semibold">
          {label ?? 'Access restricted'}
        </p>
        <p className="text-slate-400 text-xs mt-0.5 max-w-[220px] leading-relaxed">
          Your role doesn't have permission to view this section.
        </p>
      </div>
    </div>
  )
}

/** Returns true when an error is a 403 / authorization failure */
export function is403(err: any): boolean {
  if (!err) return false
  const status = err?.response?.status
  if (status === 403 || status === 401) return true
  const msg = String(err?.response?.data?.message ?? err?.message ?? '').toLowerCase()
  return msg.includes('not authorized') || msg.includes('forbidden') || msg.includes('access denied')
}
