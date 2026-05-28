import { useState } from 'react'
import { carrierService } from '../../../api/services/carrierService'
import { SpinIcon } from './shared'
import { getErrorMessage } from '../../../utils/errorMessage'

const DRIVER_STATUSES  = ['AVAILABLE', 'ON_ROUTE', 'OFF_DUTY', 'ON_LEAVE']
const VEHICLE_STATUSES = ['AVAILABLE', 'IN_TRANSIT', 'MAINTENANCE', 'RETIRED']

const driverStatusColor = (s: string): string => {
  const map: Record<string, string> = {
    AVAILABLE: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    ON_ROUTE:  'text-blue-700 bg-blue-50 border-blue-200',
    OFF_DUTY:  'text-slate-500 bg-slate-50 border-slate-200',
    ON_LEAVE:  'text-amber-700 bg-amber-50 border-amber-200',
  }
  return map[s?.toUpperCase() ?? ''] ?? 'text-slate-500 bg-slate-50 border-slate-200'
}

const vehicleStatusColor = (s: string): string => {
  const map: Record<string, string> = {
    AVAILABLE:   'text-emerald-700 bg-emerald-50 border-emerald-200',
    IN_TRANSIT:  'text-blue-700 bg-blue-50 border-blue-200',
    MAINTENANCE: 'text-amber-700 bg-amber-50 border-amber-200',
    RETIRED:     'text-red-700 bg-red-50 border-red-200',
  }
  return map[s?.toUpperCase() ?? ''] ?? 'text-slate-500 bg-slate-50 border-slate-200'
}

export default function FleetTab({ drivers, vehicles, onRefresh }: {
  drivers: any[]; vehicles: any[]; onRefresh: () => void
}) {
  const [savingDriver,  setSavingDriver]  = useState<Record<string, boolean>>({})
  const [savingVehicle, setSavingVehicle] = useState<Record<string, boolean>>({})
  const [driverErr,     setDriverErr]     = useState<Record<string, string>>({})
  const [vehicleErr,    setVehicleErr]    = useState<Record<string, string>>({})
  const [driverSearch,  setDriverSearch]  = useState('')
  const [vehicleSearch, setVehicleSearch] = useState('')

  const availDrivers  = drivers.filter(d => d.status?.toUpperCase() === 'AVAILABLE').length
  const availVehicles = vehicles.filter(v => v.status?.toUpperCase() === 'AVAILABLE').length
  const onRouteDrivers   = drivers.filter(d => d.status?.toUpperCase() === 'ON_ROUTE').length
  const inTransitVehicles = vehicles.filter(v => v.status?.toUpperCase() === 'IN_TRANSIT').length

  const updateDriver = async (driverId: string, status: string) => {
    setSavingDriver(s => ({ ...s, [driverId]: true }))
    setDriverErr(e => ({ ...e, [driverId]: '' }))
    try {
      await carrierService.updateDriverStatus(driverId, status)
      onRefresh()
    } catch (e: unknown) {
      setDriverErr(err => ({ ...err, [driverId]: getErrorMessage(e) }))
    } finally {
      setSavingDriver(s => ({ ...s, [driverId]: false }))
    }
  }

  const updateVehicle = async (vehicleId: string, status: string) => {
    setSavingVehicle(s => ({ ...s, [vehicleId]: true }))
    setVehicleErr(e => ({ ...e, [vehicleId]: '' }))
    try {
      await carrierService.updateVehicleStatus(vehicleId, status)
      onRefresh()
    } catch (e: unknown) {
      setVehicleErr(err => ({ ...err, [vehicleId]: getErrorMessage(e) }))
    } finally {
      setSavingVehicle(s => ({ ...s, [vehicleId]: false }))
    }
  }

  const selCls = "px-2 py-1 rounded-lg border text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-400 cursor-pointer disabled:opacity-50 bg-white"

  const filteredDrivers  = driverSearch.trim()
    ? drivers.filter(d => (d.driverId ?? '').toLowerCase().includes(driverSearch.toLowerCase()) || (d.name ?? '').toLowerCase().includes(driverSearch.toLowerCase()))
    : drivers

  const filteredVehicles = vehicleSearch.trim()
    ? vehicles.filter(v => (v.vehicleId ?? '').toLowerCase().includes(vehicleSearch.toLowerCase()))
    : vehicles

  return (
    <div className="space-y-6">
      {/* Fleet KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Drivers',      value: drivers.length,  color: 'text-slate-900' },
          { label: 'Available Drivers',  value: availDrivers,    color: 'text-emerald-600', sub: `${onRouteDrivers} on route` },
          { label: 'Total Vehicles',     value: vehicles.length, color: 'text-slate-900' },
          { label: 'Available Vehicles', value: availVehicles,   color: 'text-emerald-600', sub: `${inTransitVehicles} in transit` },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{k.label}</p>
            <p className={`text-3xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            {k.sub && <p className="text-slate-400 text-xs mt-1">{k.sub}</p>}
          </div>
        ))}
      </div>

      {/* Drivers */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h3 className="text-slate-800 font-semibold text-sm">Drivers</h3>
            <p className="text-slate-400 text-xs mt-0.5">{drivers.length} driver(s) · Change status inline</p>
          </div>
          <input value={driverSearch} onChange={e => setDriverSearch(e.target.value)}
            placeholder="Search by ID or name…"
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-52" />
        </div>
        {filteredDrivers.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">
            {driverSearch ? 'No drivers match your search.' : 'No drivers registered. Add drivers via the Carrier Portal.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  {['Driver ID', 'Name', 'Phone', 'Current Status', 'Update Status', ''].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDrivers.map(d => {
                  const saving = savingDriver[d.driverId]
                  const err    = driverErr[d.driverId]
                  return (
                    <tr key={d.driverId} className="hover:bg-slate-50 transition">
                      <td className="px-5 py-3 font-mono text-xs text-blue-700 font-semibold">{d.driverId}</td>
                      <td className="px-5 py-3 text-slate-700 text-xs">{d.name ?? <span className="text-slate-400 italic">—</span>}</td>
                      <td className="px-5 py-3 text-slate-500 text-xs font-mono">{d.phone ?? '—'}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold uppercase ${driverStatusColor(d.status ?? '')}`}>
                          {d.status ?? '—'}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <select
                          defaultValue={d.status ?? ''}
                          disabled={saving}
                          onChange={e => updateDriver(d.driverId, e.target.value)}
                          className={selCls}>
                          <option value="" disabled>Change…</option>
                          {DRIVER_STATUSES.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3 w-8">
                        {saving && <SpinIcon />}
                        {err && <span className="text-red-500 text-[10px]">{err}</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Vehicles */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h3 className="text-slate-800 font-semibold text-sm">Vehicles</h3>
            <p className="text-slate-400 text-xs mt-0.5">{vehicles.length} vehicle(s) · Change status inline</p>
          </div>
          <input value={vehicleSearch} onChange={e => setVehicleSearch(e.target.value)}
            placeholder="Search by vehicle ID…"
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-52" />
        </div>
        {filteredVehicles.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">
            {vehicleSearch ? 'No vehicles match your search.' : 'No vehicles registered. Add vehicles via the Carrier Portal.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  {['Vehicle ID', 'Type', 'Capacity (kg)', 'License Plate', 'Current Status', 'Update Status', ''].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVehicles.map(v => {
                  const saving = savingVehicle[v.vehicleId]
                  const err    = vehicleErr[v.vehicleId]
                  return (
                    <tr key={v.vehicleId} className="hover:bg-slate-50 transition">
                      <td className="px-5 py-3 font-mono text-xs text-blue-700 font-semibold">{v.vehicleId}</td>
                      <td className="px-5 py-3 text-slate-700 text-xs">{v.vehicleType ?? v.type ?? <span className="text-slate-400 italic">—</span>}</td>
                      <td className="px-5 py-3 text-slate-600 text-xs font-semibold">{v.capacityKg != null ? `${v.capacityKg} kg` : '—'}</td>
                      <td className="px-5 py-3 text-slate-500 text-xs font-mono">{v.registrationNumber ?? v.licensePlate ?? '—'}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold uppercase ${vehicleStatusColor(v.status ?? '')}`}>
                          {v.status ?? '—'}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <select
                          defaultValue={v.status ?? ''}
                          disabled={saving}
                          onChange={e => updateVehicle(v.vehicleId, e.target.value)}
                          className={selCls}>
                          <option value="" disabled>Change…</option>
                          {VEHICLE_STATUSES.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3 w-8">
                        {saving && <SpinIcon />}
                        {err && <span className="text-red-500 text-[10px]">{err}</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
