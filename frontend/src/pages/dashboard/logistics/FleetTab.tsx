import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { carrierService } from '../../../api/services/carrierService'
import LoadingSpinner from '../../../components/LoadingSpinner'
import ApiError from '../../../components/ApiError'
import DriverModal from '../fleet/DriverModal'
import VehicleModal from '../fleet/VehicleModal'
import ConfirmDeleteModal from '../fleet/ConfirmDeleteModal'
import DriversTab from '../fleet/DriversTab'
import VehiclesTab from '../fleet/VehiclesTab'
import { getErrorMessage } from '../../../utils/errorMessage'

export default function FleetTab() {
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
      if (deleteTarget.type === 'driver') await carrierService.deleteDriver(deleteTarget.id)
      else                                await carrierService.deleteVehicle(deleteTarget.id)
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
    <div className="space-y-4">
      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 w-fit">
        {(['drivers', 'vehicles'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition capitalize ${
              tab === t
                ? 'bg-white text-blue-700 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-700 hover:bg-white/60'
            }`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'drivers' && (
        <DriversTab
          drivers={drivers}
          isAdmin={true}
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
          isAdmin={true}
          statusBusy={statusBusy}
          actionErrors={actionErrors}
          onAddVehicle={() => setVehicleModal({ open: true })}
          onEditVehicle={v => setVehicleModal({ open: true, existing: v })}
          onDeleteVehicle={id => setDeleteTarget({ id, type: 'vehicle' })}
          onChangeStatus={changeVehicleStatus}
        />
      )}

      {driverModal.open && (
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
          label={deleteTarget.type === 'driver' ? 'Driver' : 'Vehicle'}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  )
}
