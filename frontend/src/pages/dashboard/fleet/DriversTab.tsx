import { thCls, tdCls, driverStatusColor, DRIVER_STATUSES } from './shared'

interface DriversTabProps {
  drivers: any[]
  isAdmin: boolean
  statusBusy: Record<string, boolean>
  actionErrors: Record<string, string>
  onAddDriver: () => void
  onEditDriver: (d: any) => void
  onDeleteDriver: (id: string) => void
  onChangeStatus: (id: string, status: string) => void
}

export default function DriversTab({
  drivers, isAdmin, statusBusy, actionErrors,
  onAddDriver, onEditDriver, onDeleteDriver, onChangeStatus,
}: DriversTabProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-slate-800 font-semibold text-sm">Drivers</h2>
          <p className="text-slate-400 text-xs mt-0.5">{drivers.length} registered driver(s)</p>
        </div>
        <button onClick={onAddDriver}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-sm">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add Driver
        </button>
      </div>

      {drivers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 gap-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center">
            <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
            </svg>
          </div>
          <p className="text-slate-500 text-sm font-medium">No drivers registered</p>
          <button onClick={onAddDriver}
            className="text-emerald-600 hover:text-emerald-700 text-xs font-medium underline underline-offset-2">
            Register the first driver
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className={thCls}>Driver ID</th>
                <th className={thCls}>License</th>
                <th className={thCls}>Phone</th>
                <th className={thCls}>Max Hrs/Day</th>
                <th className={thCls}>Shifts</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {drivers.map(d => (
                <tr key={d.driverId} className="hover:bg-slate-50 transition-colors">
                  <td className={`${tdCls} font-mono text-xs text-blue-700 font-semibold`}>{d.driverId}</td>
                  <td className={`${tdCls} text-slate-600 text-xs font-mono`}>{d.licenseNumber ?? '—'}</td>
                  <td className={`${tdCls} text-slate-600 text-xs`}>{d.phone ?? '—'}</td>
                  <td className={`${tdCls} text-slate-600 text-xs text-center`}>{d.maxDailyHours ?? '—'}</td>
                  <td className={`${tdCls}`}>
                    {d.shiftScheduleJson ? (() => {
                      try {
                        const shifts = JSON.parse(d.shiftScheduleJson)
                        return (
                          <div className="flex flex-wrap gap-1">
                            {shifts.map((s: any, i: number) => (
                              <span key={i} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono">
                                {s.day} {s.start}–{s.end}
                              </span>
                            ))}
                          </div>
                        )
                      } catch { return <span className="text-slate-400 text-xs">—</span> }
                    })() : <span className="text-slate-400 text-xs">—</span>}
                  </td>
                  <td className={tdCls}>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${driverStatusColor(d.status)}`}>
                        {d.status ?? '—'}
                      </span>
                      {actionErrors[d.driverId] && (
                        <span className="text-red-500 text-[10px]">{actionErrors[d.driverId]}</span>
                      )}
                    </div>
                  </td>
                  <td className={tdCls}>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {/* Status change */}
                      <select
                        value={d.status ?? ''}
                        disabled={statusBusy[d.driverId]}
                        onChange={e => onChangeStatus(d.driverId, e.target.value)}
                        className="px-2 py-1 rounded-lg border border-slate-200 text-slate-600 text-xs focus:outline-none focus:ring-1 focus:ring-blue-400 disabled:opacity-50">
                        {DRIVER_STATUSES.map(s => <option key={s}>{s}</option>)}
                      </select>
                      {/* Edit */}
                      <button onClick={() => onEditDriver(d)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                        title="Edit driver">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
                        </svg>
                      </button>
                      {/* Delete — ADMIN only */}
                      {isAdmin && (
                        <button onClick={() => onDeleteDriver(d.driverId)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                          title="Delete driver">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
