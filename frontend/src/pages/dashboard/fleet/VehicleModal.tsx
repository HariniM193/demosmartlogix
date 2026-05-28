import { useState } from 'react'
import toast from 'react-hot-toast'
import { carrierService } from '../../../api/services/carrierService'
import { cls, labelCls, XIcon, VEHICLE_TYPES } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

export default function VehicleModal({ existing, onClose, onSaved }: {
  existing?: any; onClose: () => void; onSaved: () => void
}) {
  const isEdit = !!existing
  const [vehicleId,   setVehicleId]   = useState(existing?.vehicleId          ?? '')
  const [fleetId,     setFleetId]     = useState(String(existing?.fleetId      ?? ''))
  const [type,        setType]        = useState(existing?.type                ?? 'VAN')
  const [capKg,       setCapKg]       = useState(String(existing?.capacityKg   ?? ''))
  const [capM3,       setCapM3]       = useState(String(existing?.capacityVolumeM3 ?? ''))
  const [regNum,      setRegNum]      = useState(existing?.registrationNumber  ?? '')
  const [saving, setSaving] = useState(false)
  const [err,    setErr]    = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setSaving(true)
    const body: Record<string, any> = {
      vehicleId,
      type,
      capacityKg: Number(capKg),
      registrationNumber: regNum,
    }
    if (fleetId)  body.fleetId          = Number(fleetId)
    if (capM3)    body.capacityVolumeM3  = Number(capM3)
    try {
      if (isEdit) {
        await carrierService.updateVehicle(existing.vehicleId, body)
        toast.success('Vehicle updated')
      } else {
        await carrierService.createVehicle(body)
        toast.success('Vehicle registered')
      }
      onSaved()
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="bg-violet-700 px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold text-sm">{isEdit ? 'Edit Vehicle' : 'Register New Vehicle'}</h3>
            {isEdit && <p className="text-violet-200 text-xs mt-0.5 font-mono">{existing.vehicleId}</p>}
          </div>
          <button onClick={onClose} className="text-violet-200 hover:text-white"><XIcon /></button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          <ErrorBanner message={err} onDismiss={() => setErr('')} />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Vehicle ID <span className="text-red-400">*</span></label>
              <input value={vehicleId} onChange={e => setVehicleId(e.target.value)} required
                disabled={isEdit} placeholder="VEH-001"
                className={`${cls} ${isEdit ? 'opacity-60 cursor-not-allowed' : ''}`} />
            </div>
            <div>
              <label className={labelCls}>Fleet ID <span className="text-slate-400 font-normal">(optional)</span></label>
              <input type="number" value={fleetId} onChange={e => setFleetId(e.target.value)}
                min={1} placeholder="1" className={cls} />
            </div>
            <div>
              <label className={labelCls}>Type <span className="text-red-400">*</span></label>
              <select value={type} onChange={e => setType(e.target.value)} className={cls}>
                {VEHICLE_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Capacity (kg) <span className="text-red-400">*</span></label>
              <input type="number" value={capKg} onChange={e => setCapKg(e.target.value)} required
                min={0.1} step="any" placeholder="3500" className={cls} />
            </div>
            <div>
              <label className={labelCls}>Capacity (m³)</label>
              <input type="number" value={capM3} onChange={e => setCapM3(e.target.value)}
                min={0.1} step="any" placeholder="12.5" className={cls} />
            </div>
            <div>
              <label className={labelCls}>Registration No. <span className="text-red-400">*</span></label>
              <input value={regNum} onChange={e => setRegNum(e.target.value)} required
                placeholder="TN01AB1234" className={cls} />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium disabled:opacity-60 transition">
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Register Vehicle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
