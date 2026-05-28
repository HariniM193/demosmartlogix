import { useState } from 'react'
import toast from 'react-hot-toast'
import { carrierService } from '../../../api/services/carrierService'
import { cls, labelCls, XIcon, WEEK_DAYS } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

interface ShiftRow { day: string; start: string; end: string }

export default function DriverModal({ existing, onClose, onSaved }: {
  existing?: any; onClose: () => void; onSaved: () => void
}) {
  const isEdit = !!existing
  const [driverId,     setDriverId]     = useState(existing?.driverId      ?? '')
  const [userId,       setUserId]       = useState(String(existing?.userId  ?? ''))
  const [name,         setName]         = useState(existing?.name           ?? '')
  const [license,      setLicense]      = useState(existing?.licenseNumber  ?? '')
  const [phone,        setPhone]        = useState(existing?.phone          ?? '')
  const [maxHours,     setMaxHours]     = useState(String(existing?.maxDailyHours ?? ''))
  const [shifts, setShifts] = useState<ShiftRow[]>(() => {
    try {
      const parsed = existing?.shiftScheduleJson ? JSON.parse(existing.shiftScheduleJson) : []
      return parsed.length ? parsed : [{ day: 'MON', start: '08:00', end: '17:00' }]
    } catch { return [{ day: 'MON', start: '08:00', end: '17:00' }] }
  })
  const [saving, setSaving] = useState(false)
  const [err,    setErr]    = useState('')

  const addShift    = () => setShifts(s => [...s, { day: 'MON', start: '08:00', end: '17:00' }])
  const removeShift = (i: number) => setShifts(s => s.filter((_, idx) => idx !== i))
  const updateShift = (i: number, field: keyof ShiftRow, val: string) =>
    setShifts(s => s.map((r, idx) => idx === i ? { ...r, [field]: val } : r))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setSaving(true)
    if (phone && !/^[0-9]{10}$/.test(phone)) {
      setErr('Phone must be exactly 10 digits.'); setSaving(false); return
    }
    if (license.length < 5 || license.length > 20) {
      setErr('License number must be 5–20 characters.'); setSaving(false); return
    }
    const body = {
      driverId,
      userId: Number(userId),
      name: name || undefined,
      licenseNumber: license,
      phone,
      maxDailyHours: maxHours ? Number(maxHours) : undefined,
      shiftScheduleJson: shifts.length ? JSON.stringify(shifts) : undefined,
    }
    try {
      if (isEdit) {
        await carrierService.updateDriver(existing.driverId, body)
        toast.success('Driver updated')
      } else {
        await carrierService.createDriver(body)
        toast.success('Driver registered')
      }
      onSaved()
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col">
        <div className="bg-emerald-700 px-6 py-4 rounded-t-2xl flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-white font-semibold text-sm">{isEdit ? 'Edit Driver' : 'Register New Driver'}</h3>
            {isEdit && <p className="text-emerald-200 text-xs mt-0.5 font-mono">{existing.driverId}</p>}
          </div>
          <button onClick={onClose} className="text-emerald-200 hover:text-white"><XIcon /></button>
        </div>

        <form onSubmit={submit} className="flex flex-col flex-1 overflow-hidden">
          <div className="overflow-y-auto flex-1 p-6 space-y-5">
            <ErrorBanner message={err} onDismiss={() => setErr('')} />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Driver ID <span className="text-red-400">*</span></label>
                <input value={driverId} onChange={e => setDriverId(e.target.value)} required
                  disabled={isEdit} placeholder="DRV-001"
                  className={`${cls} ${isEdit ? 'opacity-60 cursor-not-allowed' : ''}`} />
              </div>
              <div>
                <label className={labelCls}>User ID <span className="text-red-400">*</span></label>
                <input type="number" value={userId} onChange={e => setUserId(e.target.value)} required min={1}
                  placeholder="101" className={cls} />
              </div>
              <div className="col-span-2">
                <label className={labelCls}>Full Name</label>
                <input value={name} onChange={e => setName(e.target.value)}
                  placeholder="e.g. Rajan Kumar" className={cls} />
              </div>
              <div>
                <label className={labelCls}>License Number <span className="text-red-400">*</span></label>
                <input value={license} onChange={e => setLicense(e.target.value)} required
                  minLength={5} maxLength={20} placeholder="TN01-2025-0001" className={cls} />
                <p className="text-slate-400 text-[10px] mt-1">5–20 characters</p>
              </div>
              <div>
                <label className={labelCls}>Phone <span className="text-red-400">*</span></label>
                <input value={phone} onChange={e => setPhone(e.target.value)} required
                  maxLength={10} placeholder="9876543210" className={cls} />
                <p className="text-slate-400 text-[10px] mt-1">10 digits only</p>
              </div>
              <div>
                <label className={labelCls}>Max Daily Hours</label>
                <input type="number" value={maxHours} onChange={e => setMaxHours(e.target.value)}
                  min={1} max={24} placeholder="8" className={cls} />
              </div>
            </div>

            {/* Shift Schedule */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-slate-600 text-xs font-semibold uppercase tracking-wide">Shift Schedule</label>
                <button type="button" onClick={addShift}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-medium transition">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                  Add Shift
                </button>
              </div>
              <div className="space-y-2 rounded-xl border border-slate-200 overflow-hidden">
                <div className="grid grid-cols-[1fr_1fr_1fr_auto] bg-slate-50 border-b border-slate-200 px-3 py-2 gap-2">
                  {['Day', 'Start', 'End', ''].map(h => (
                    <span key={h} className="text-slate-500 text-[10px] font-semibold uppercase tracking-wide">{h}</span>
                  ))}
                </div>
                {shifts.map((s, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 px-3 py-2 items-center">
                    <select value={s.day} onChange={e => updateShift(i, 'day', e.target.value)}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-400">
                      {WEEK_DAYS.map(d => <option key={d}>{d}</option>)}
                    </select>
                    <input type="time" value={s.start} onChange={e => updateShift(i, 'start', e.target.value)}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-400" />
                    <input type="time" value={s.end} onChange={e => updateShift(i, 'end', e.target.value)}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-400" />
                    <button type="button" onClick={() => removeShift(i)}
                      className="p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition">
                      <XIcon />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-slate-100 flex gap-3 shrink-0">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium disabled:opacity-60 transition">
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Register Driver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
