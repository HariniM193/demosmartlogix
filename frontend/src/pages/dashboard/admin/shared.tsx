export const inp = "w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 transition"
export const lbl = "block text-slate-600 text-xs font-semibold mb-1.5"

export function roleBadge(roleName: string = ''): string {
  const r = roleName.toUpperCase()
  if (r.includes('ADMIN'))    return 'bg-red-100 text-red-700 border border-red-200'
  if (['LOGISTICS_MANAGER', 'CARRIER_MANAGER'].some(x => r.includes(x)))
                              return 'bg-blue-100 text-blue-700 border border-blue-200'
  if (r.includes('FINANCE'))  return 'bg-emerald-100 text-emerald-700 border border-emerald-200'
  if (['DISPATCHER','DRIVER'].some(x => r.includes(x)))
                              return 'bg-amber-100 text-amber-700 border border-amber-200'
  if (['MERCHANT','CUSTOMER'].some(x => r.includes(x)))
                              return 'bg-violet-100 text-violet-700 border border-violet-200'
  return 'bg-slate-100 text-slate-600 border border-slate-200'
}

export function SectionHeader({ title, sub, badge }: { title: string; sub?: string; badge?: string }) {
  return (
    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
      <div>
        <h2 className="text-slate-800 font-semibold text-sm flex items-center gap-2">
          {title}
          {badge && (
            <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold border border-red-200">
              {badge}
            </span>
          )}
        </h2>
        {sub && <p className="text-slate-400 text-xs mt-0.5">{sub}</p>}
      </div>
    </div>
  )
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
