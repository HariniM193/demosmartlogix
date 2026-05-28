import SectionLocked, { is403 } from '../../../components/SectionLocked'

export default function AuditSection({ auditPackages, sectErrs, canCreateAudit, isAdmin, auditError, onOpenAuditModal, onDeleteTarget }: {
  auditPackages: any[]
  sectErrs: Record<string, any>
  canCreateAudit: boolean
  isAdmin: boolean
  auditError: string
  onOpenAuditModal: (pkg: any | null) => void
  onDeleteTarget: (t: { id: any; label: string }) => void
}) {
  if (sectErrs.audit && is403(sectErrs.audit)) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-teal-500" />
          <div className="flex-1">
            <h2 className="text-slate-800 font-semibold text-sm">Audit Packages</h2>
            <p className="text-slate-400 text-xs mt-0.5">Compliance bundles · audit_log</p>
          </div>
        </div>
        <SectionLocked label="Audit packages not available for your role" />
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-teal-500" />
        <div className="flex-1">
          <h2 className="text-slate-800 font-semibold text-sm">Audit Packages</h2>
          <p className="text-slate-400 text-xs mt-0.5">
            Compliance bundles generated from the <span className="font-mono">audit_log</span> table ·{' '}
            {auditPackages.length} package(s) on record
          </p>
        </div>
        {canCreateAudit && (
          <button onClick={() => onOpenAuditModal(null)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white rounded-lg transition">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            New Audit Package
          </button>
        )}
      </div>

      {/* What is the audit_log? */}
      <div className="px-6 py-3 bg-teal-50 border-b border-teal-100 flex items-start gap-2">
        <svg className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
        </svg>
        <p className="text-teal-700 text-xs leading-relaxed">
          The <span className="font-mono font-semibold">audit_log</span> table records every system action:
          user ID, action type, resource type &amp; ID, details JSON, and timestamp.
          <strong className="ml-1">Audit Packages</strong> bundle a time period of these logs into a compliance archive
          (contentsJson metadata + optional package URI to the stored archive file).
          Roles: <span className="font-mono">FINANCE_OFFICER</span> and <span className="font-mono">ADMIN</span> can create;
          <span className="font-mono ml-1">ADMIN</span> can delete.
        </p>
      </div>

      {auditError && (
        <div className="mx-6 mt-4 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {auditError}
        </div>
      )}

      {auditPackages.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-center px-6">
          <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
          </svg>
          <p className="text-slate-500 text-sm font-medium">No audit packages yet</p>
          <p className="text-slate-400 text-xs max-w-sm">
            Audit packages are compliance bundles created for a specific time period.
            {canCreateAudit && ' Click "New Audit Package" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left">
                {['Package ID', 'Period', 'Generated At', 'Contents', 'Package URI', ''].map(h => (
                  <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditPackages.map(ap => {
                let contentPreview = '—'
                try {
                  const obj = JSON.parse(ap.contentsJson || '{}')
                  const keys = Object.keys(obj)
                  contentPreview = keys.length
                    ? keys.slice(0, 3).map(k => `${k}: ${obj[k]}`).join(' · ') + (keys.length > 3 ? ` +${keys.length - 3} more` : '')
                    : '(empty)'
                } catch { contentPreview = ap.contentsJson?.slice(0, 60) ?? '—' }

                return (
                  <tr key={ap.packageId} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-teal-700">
                      #{ap.packageId}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 text-xs whitespace-nowrap">
                      <div className="flex flex-col gap-0.5">
                        <span>{ap.periodStart ? new Date(ap.periodStart).toLocaleString() : '—'}</span>
                        <span className="text-slate-400">→ {ap.periodEnd ? new Date(ap.periodEnd).toLocaleString() : '—'}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 text-xs whitespace-nowrap">
                      {ap.generatedAt ? new Date(ap.generatedAt).toLocaleString() : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 text-xs max-w-[220px]">
                      <span className="truncate block" title={ap.contentsJson ?? ''}>{contentPreview}</span>
                    </td>
                    <td className="px-5 py-3.5 text-xs max-w-[180px] truncate">
                      {ap.packageUri ? (
                        <a href={ap.packageUri} target="_blank" rel="noreferrer"
                          className="text-blue-600 hover:underline flex items-center gap-1">
                          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                          </svg>
                          <span className="truncate">{ap.packageUri}</span>
                        </a>
                      ) : (
                        <span className="text-slate-300 italic">No URI stored</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <button onClick={() => onOpenAuditModal(ap)}
                          className="text-xs text-teal-600 hover:text-teal-800 font-medium transition">
                          View
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => onDeleteTarget({ id: ap.packageId, label: `Audit Package #${ap.packageId}` })}
                            className="text-red-400 hover:text-red-600 transition" title="Delete">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
