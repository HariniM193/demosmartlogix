import { thCls, tdCls, vehicleStatusColor, vehicleTypeColor, VEHICLE_STATUSES } from './shared'

interface VehiclesTabProps {
  vehicles: any[]
  isAdmin: boolean
  statusBusy: Record<string, boolean>
  actionErrors: Record<string, string>
  onAddVehicle: () => void
  onEditVehicle: (v: any) => void
  onDeleteVehicle: (id: string) => void
  onChangeStatus: (id: string, status: string) => void
}

export default function VehiclesTab({
  vehicles, isAdmin, statusBusy, actionErrors,
  onAddVehicle, onEditVehicle, onDeleteVehicle, onChangeStatus,
}: VehiclesTabProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-slate-800 font-semibold text-sm">Vehicles</h2>
          <p className="text-slate-400 text-xs mt-0.5">{vehicles.length} registered vehicle(s)</p>
        </div>
        <button onClick={onAddVehicle}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition shadow-sm">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add Vehicle
        </button>
      </div>

      {vehicles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 gap-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center">
            <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
            </svg>
          </div>
          <p className="text-slate-500 text-sm font-medium">No vehicles registered</p>
          <button onClick={onAddVehicle}
            className="text-violet-600 hover:text-violet-700 text-xs font-medium underline underline-offset-2">
            Register the first vehicle
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className={thCls}>Vehicle ID</th>
                <th className={thCls}>Type</th>
                <th className={thCls}>Capacity (kg)</th>
                <th className={thCls}>Volume (m³)</th>
                <th className={thCls}>Registration</th>
                <th className={thCls}>Fleet ID</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map(v => (
                <tr key={v.vehicleId} className="hover:bg-slate-50 transition-colors">
                  <td className={`${tdCls} font-mono text-xs text-blue-700 font-semibold`}>{v.vehicleId}</td>
                  <td className={tdCls}>
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${vehicleTypeColor(v.type)}`}>
                      {v.type ?? '—'}
                    </span>
                  </td>
                  <td className={`${tdCls} text-slate-700 text-xs font-medium`}>
                    {v.capacityKg != null ? `${v.capacityKg} kg` : '—'}
                  </td>
                  <td className={`${tdCls} text-slate-500 text-xs`}>
                    {v.capacityVolumeM3 != null ? `${v.capacityVolumeM3} m³` : '—'}
                  </td>
                  <td className={`${tdCls} font-mono text-xs text-slate-600`}>{v.registrationNumber ?? '—'}</td>
                  <td className={`${tdCls} text-slate-500 text-xs`}>{v.fleetId ?? '—'}</td>
                  <td className={tdCls}>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${vehicleStatusColor(v.status)}`}>
                        {v.status ?? '—'}
                      </span>
                      {actionErrors[v.vehicleId] && (
                        <span className="text-red-500 text-[10px]">{actionErrors[v.vehicleId]}</span>
                      )}
                    </div>
                  </td>
                  <td className={tdCls}>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {/* Status change */}
                      <select
                        value={v.status ?? ''}
                        disabled={statusBusy[v.vehicleId]}
                        onChange={e => onChangeStatus(v.vehicleId, e.target.value)}
                        className="px-2 py-1 rounded-lg border border-slate-200 text-slate-600 text-xs focus:outline-none focus:ring-1 focus:ring-blue-400 disabled:opacity-50">
                        {VEHICLE_STATUSES.map(s => <option key={s}>{s}</option>)}
                      </select>
                      {/* Edit */}
                      <button onClick={() => onEditVehicle(v)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                        title="Edit vehicle">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
                        </svg>
                      </button>
                      {/* Delete — ADMIN only */}
                      {isAdmin && (
                        <button onClick={() => onDeleteVehicle(v.vehicleId)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                          title="Delete vehicle">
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
