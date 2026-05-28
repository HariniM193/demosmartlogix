import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { carrierService } from '../../api/services/carrierService'
import { useAuth } from '../../context/AuthContext'
import LoadingSpinner from '../../components/LoadingSpinner'
import ApiError from '../../components/ApiError'
import DriverModal from './fleet/DriverModal'
import VehicleModal from './fleet/VehicleModal'
import ConfirmDeleteModal from './fleet/ConfirmDeleteModal'
import DriversTab from './fleet/DriversTab'
import VehiclesTab from './fleet/VehiclesTab'
import { getErrorMessage } from '../../utils/errorMessage'

export default function FleetManagementPage() {
  const { user } = useAuth()
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN'

  const [tab, setTab] = useState<'drivers' | 'vehicles'>('drivers')

  const [drivers,  setDrivers]  = useState<any[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState<any>(null)

  const [driverModal,  setDriverModal]  = useState<{ open: boolean; existing?: any }>({ open: false })
  const [vehicleModal, setVehicleModal] = useState<{ open: boolean; existing?: any }>({ open: false })
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; type: 'driver' | 'vehicle' } | null>(null)

  const [statusBusy,   setStatusBusy]   = useState<Record<string, boolean>>({})
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const [dr, veh] = await Promise.allSettled([
        carrierService.getAllDrivers(),
        carrierService.getAllVehicles(),
      ])
      setDrivers(dr.status   === 'fulfilled' ? dr.value.data  ?? [] : [])
      setVehicles(veh.status === 'fulfilled' ? veh.value.data ?? [] : [])
      if (dr.status === 'rejected') setError(dr.reason)
      else if (veh.status === 'rejected') setError(veh.reason)
    } catch (e) { setError(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const changeDriverStatus = async (id: string, status: string) => {
    setStatusBusy(b => ({ ...b, [id]: true }))
    setActionErrors(e => ({ ...e, [id]: '' }))
    try { await carrierService.updateDriverStatus(id, status); toast.success('Driver status updated'); load() }
    catch (e: unknown) { setActionErrors(prev => ({ ...prev, [id]: getErrorMessage(e) })); toast.error(getErrorMessage(e)) }
    finally { setStatusBusy(b => ({ ...b, [id]: false })) }
  }

  const changeVehicleStatus = async (id: string, status: string) => {
    setStatusBusy(b => ({ ...b, [id]: true }))
    setActionErrors(e => ({ ...e, [id]: '' }))
    try { await carrierService.updateVehicleStatus(id, status); toast.success('Vehicle status updated'); load() }
    catch (e: unknown) { setActionErrors(prev => ({ ...prev, [id]: getErrorMessage(e) })); toast.error(getErrorMessage(e)) }
    finally { setStatusBusy(b => ({ ...b, [id]: false })) }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      if (deleteTarget.type === 'driver')  await carrierService.deleteDriver(deleteTarget.id)
      else                                 await carrierService.deleteVehicle(deleteTarget.id)
      toast.success(`${deleteTarget.type === 'driver' ? 'Driver' : 'Vehicle'} deleted`)
      setDeleteTarget(null); load()
    } catch (e: unknown) {
      setActionErrors(prev => ({ ...prev, [deleteTarget.id]: getErrorMessage(e) }))
      toast.error(getErrorMessage(e))
      setDeleteTarget(null)
    }
  }

  if (loading) return <LoadingSpinner message="Loading fleet data…" />
  if (error)   return <ApiError message={error?.response?.data?.message || error?.message} status={error?.response?.status} onRetry={load} />

  return (
    <div className="space-y-6">
      {driverModal.open  && (
        <DriverModal
          existing={driverModal.existing}
          onClose={() => setDriverModal({ open: false })}
          onSaved={() => { setDriverModal({ open: false }); load() }}
        />
      )}
      {vehicleModal.open && (
        <VehicleModal
          existing={vehicleModal.existing}
          onClose={() => setVehicleModal({ open: false })}
          onSaved={() => { setVehicleModal({ open: false }); load() }}
        />
      )}
      {deleteTarget && (
        <ConfirmDeleteModal
          label={deleteTarget.id}
          onConfirm={confirmDelete}
          onClose={() => setDeleteTarget(null)}
        />
      )}

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-800 font-bold text-lg">Fleet Management</h1>
          <p className="text-slate-400 text-xs mt-0.5">Register and manage drivers and vehicles</p>
        </div>
        <button onClick={load}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-100 border border-slate-200 transition">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Fleet KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Drivers',   value: drivers.length,                                                          color: 'text-slate-900' },
          { label: 'Available',       value: drivers.filter(d => d.status?.toUpperCase() === 'AVAILABLE').length,      color: 'text-emerald-600' },
          { label: 'On Route',        value: drivers.filter(d => d.status?.toUpperCase() === 'ON_ROUTE').length,       color: 'text-blue-600' },
          { label: 'Total Vehicles',  value: vehicles.length,                                                          color: 'text-slate-900' },
          { label: 'Veh. Available',  value: vehicles.filter(v => v.status?.toUpperCase() === 'AVAILABLE').length,     color: 'text-emerald-600' },
          { label: 'Maintenance',     value: vehicles.filter(v => v.status?.toUpperCase() === 'MAINTENANCE').length,   color: 'text-amber-600' },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wide leading-tight">{k.label}</p>
            <p className={`text-2xl font-bold mt-1 ${k.color}`}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1 w-fit">
        {(['drivers', 'vehicles'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition ${tab === t ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {t === 'drivers'
              ? `Drivers (${drivers.length})`
              : `Vehicles (${vehicles.length})`}
          </button>
        ))}
      </div>

      {tab === 'drivers' && (
        <DriversTab
          drivers={drivers}
          isAdmin={isAdmin}
          statusBusy={statusBusy}
          actionErrors={actionErrors}
          onAddDriver={() => setDriverModal({ open: true })}
          onEditDriver={d => setDriverModal({ open: true, existing: d })}
          onDeleteDriver={id => setDeleteTarget({ id, type: 'driver' })}
          onChangeStatus={changeDriverStatus}
        />
      )}

      {tab === 'vehicles' && (
        <VehiclesTab
          vehicles={vehicles}
          isAdmin={isAdmin}
          statusBusy={statusBusy}
          actionErrors={actionErrors}
          onAddVehicle={() => setVehicleModal({ open: true })}
          onEditVehicle={v => setVehicleModal({ open: true, existing: v })}
          onDeleteVehicle={id => setDeleteTarget({ id, type: 'vehicle' })}
          onChangeStatus={changeVehicleStatus}
        />
      )}
    </div>
  )
}
