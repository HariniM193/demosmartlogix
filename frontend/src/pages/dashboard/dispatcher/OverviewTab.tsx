import StatusPill from '../../../components/StatusPill'
import { statusVariant, DLQ_THRESHOLD, DispatcherTab } from './shared'

export default function OverviewTab({ manifests, exceptions, drivers, vehicles, onTabChange }: {
  manifests: any[]; exceptions: any[]; drivers: any[]; vehicles: any[]
  onTabChange: (t: DispatcherTab) => void
}) {
  const activeCount    = manifests.filter(m => ['STARTED', 'DISPATCHED'].includes(m.status?.toUpperCase())).length
  const pendingCount   = manifests.filter(m => ['OPTIMIZED', 'MANUALLY_OPTIMIZED'].includes(m.status?.toUpperCase())).length
  const completedCount = manifests.filter(m => m.status?.toUpperCase() === 'COMPLETED').length
  const dlqCount       = exceptions.filter(ex => (ex.retryCount ?? 0) >= DLQ_THRESHOLD).length
  const availDrivers   = drivers.filter(d => d.status?.toUpperCase() === 'AVAILABLE').length
  const availVehicles  = vehicles.filter(v => v.status?.toUpperCase() === 'AVAILABLE').length

  const kpis = [
    { label: 'Total Manifests',      value: manifests.length,   color: 'text-slate-900',   bg: 'bg-slate-50',   border: 'border-slate-200' },
    { label: 'Active / In Transit',  value: activeCount,        color: 'text-blue-600',    bg: 'bg-blue-50',    border: 'border-blue-200' },
    { label: 'Pending Dispatch',     value: pendingCount,       color: 'text-amber-600',   bg: 'bg-amber-50',   border: 'border-amber-200' },
    { label: 'Completed Today',      value: completedCount,     color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200' },
    { label: 'Open Exceptions',      value: exceptions.length,  color: dlqCount > 0 ? 'text-red-600' : 'text-amber-600', bg: dlqCount > 0 ? 'bg-red-50' : 'bg-amber-50', border: dlqCount > 0 ? 'border-red-200' : 'border-amber-200',
      sub: dlqCount > 0 ? `${dlqCount} in DLQ` : undefined },
    { label: 'Available Drivers',    value: availDrivers,       color: 'text-indigo-600',  bg: 'bg-indigo-50',  border: 'border-indigo-200',
      sub: `of ${drivers.length} total` },
    { label: 'Available Vehicles',   value: availVehicles,      color: 'text-violet-600',  bg: 'bg-violet-50',  border: 'border-violet-200',
      sub: `of ${vehicles.length} total` },
  ]

  const recentManifests = manifests.slice(0, 8)

  const quickActions = [
    {
      title: 'Generate Manifest', desc: 'Create a new delivery route and assign driver + vehicle',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
      ),
      color: 'bg-blue-600 text-white hover:bg-blue-700', tab: 'manifests' as DispatcherTab,
    },
    {
      title: 'Manage Fleet', desc: 'View and update driver and vehicle availability',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
        </svg>
      ),
      color: 'bg-indigo-600 text-white hover:bg-indigo-700', tab: 'fleet' as DispatcherTab,
    },
    {
      title: 'Exception Queue', desc: `${exceptions.length} open · ${dlqCount} DLQ`,
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
      ),
      color: dlqCount > 0 ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-amber-500 text-white hover:bg-amber-600',
      tab: 'exceptions' as DispatcherTab,
    },
    {
      title: 'All Manifests', desc: 'Filter, dispatch, and manage all routes',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
        </svg>
      ),
      color: 'bg-slate-700 text-white hover:bg-slate-800', tab: 'manifests' as DispatcherTab,
    },
  ]

  return (
    <div className="space-y-6">
      {/* KPI grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {kpis.map(k => (
          <div key={k.label} className={`rounded-xl p-4 border ${k.bg} ${k.border}`}>
            <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-wide leading-tight">{k.label}</p>
            <p className={`text-2xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            {k.sub && <p className="text-[10px] text-slate-400 mt-0.5">{k.sub}</p>}
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Quick Actions</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.map(a => (
            <button key={a.title} onClick={() => onTabChange(a.tab)}
              className={`flex flex-col items-start gap-3 p-4 rounded-xl text-left transition shadow-sm ${a.color}`}>
              <div className="opacity-90">{a.icon}</div>
              <div>
                <p className="font-semibold text-sm">{a.title}</p>
                <p className="text-xs opacity-80 mt-0.5">{a.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent manifests */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-slate-800 font-semibold text-sm">Recent Manifests</h3>
            <p className="text-slate-400 text-xs mt-0.5">Showing {recentManifests.length} most recent</p>
          </div>
          <button onClick={() => onTabChange('manifests')}
            className="text-blue-600 text-xs font-medium hover:underline">View all →</button>
        </div>
        {recentManifests.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">No manifests yet. Generate your first manifest.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  {['Manifest ID', 'Driver', 'Stops', 'Scheduled', 'Status'].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentManifests.map(m => (
                  <tr key={m.manifestId} className="hover:bg-slate-50 transition">
                    <td className="px-5 py-3 font-mono text-xs text-blue-700 font-semibold">{m.manifestId}</td>
                    <td className="px-5 py-3 text-slate-700 text-xs font-mono">{m.driverId ?? <span className="text-red-500">No driver</span>}</td>
                    <td className="px-5 py-3 text-slate-700 text-xs font-semibold">{m.stops?.length ?? 0}</td>
                    <td className="px-5 py-3 text-slate-500 text-xs">{m.scheduledDate ?? '—'}</td>
                    <td className="px-5 py-3">
                    {(() => {
                      const mExcs = exceptions.filter(ex =>
                        (m.stops ?? []).some((s: any) => s.fulfillmentId === ex.fulfillmentId))
                      const hasHub = mExcs.some(ex => (ex.suggestedAction ?? '').toUpperCase() === 'RETURN_TO_HUB')
                      const hasExc = mExcs.length > 0
                      return (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <StatusPill status={statusVariant(m.status)} label={m.status ?? '—'} />
                          {hasExc && (
                            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${hasHub ? 'bg-red-100 text-red-700 border-red-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>
                              <svg className="w-2.5 h-2.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                              </svg>
                              {hasHub ? 'RETURN TO HUB' : `${mExcs.length} EXCEPTION${mExcs.length > 1 ? 'S' : ''}`}
                            </span>
                          )}
                        </div>
                      )
                    })()}
                  </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
