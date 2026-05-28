import SectionLocked, { is403 } from '../../../components/SectionLocked'

export default function ReportsSection({ reports, sectErrs }: {
  reports: any[]
  sectErrs: Record<string, any>
}) {
  if (sectErrs.reports && is403(sectErrs.reports)) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-slate-800 font-semibold text-sm">Generated Reports</h2>
        </div>
        <SectionLocked label="Reports not available for your role" />
      </div>
    )
  }

  if (reports.length === 0) return null

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="text-slate-800 font-semibold text-sm">Generated Reports</h2>
        <p className="text-slate-400 text-xs mt-0.5">{reports.length} report(s) on record</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left">
              {['Report ID', 'Scope', 'Generated At', 'Report URI'].map(h => (
                <th key={h} className="px-6 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {reports.map(r => (
              <tr key={r.reportId} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-3.5 font-mono text-xs text-slate-500">{r.reportId}</td>
                <td className="px-6 py-3.5 text-slate-700 font-medium">{r.scope ?? '—'}</td>
                <td className="px-6 py-3.5 text-slate-500 text-xs">{r.generatedAt ? new Date(r.generatedAt).toLocaleString() : '—'}</td>
                <td className="px-6 py-3.5 text-xs text-blue-600 truncate max-w-[200px]">
                  {r.reportUri
                    ? <a href={r.reportUri} target="_blank" rel="noreferrer" className="hover:underline">{r.reportUri}</a>
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
