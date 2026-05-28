import { useState, useEffect, Fragment } from 'react'
import toast from 'react-hot-toast'
import StatusPill from '../../../components/StatusPill'
import { manifestService } from '../../../api/services/manifestService'
import { carrierService } from '../../../api/services/carrierService'
import { managerService } from '../../../api/services/managerService'
import { pricingService } from '../../../api/services/pricingService'
import { statusVariant, SpinIcon, XIcon } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

const STATUS_FLOW = ['OPTIMIZED', 'MANUALLY_OPTIMIZED', 'DISPATCHED', 'STARTED', 'COMPLETED']

function ActionBtn({ onClick, disabled, color, icon, label }: {
  onClick: () => void; disabled?: boolean; color: string; icon: React.ReactNode; label: string
}) {
  return (
    <button onClick={onClick} disabled={disabled}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed ${color}`}>
      {icon}{label}
    </button>
  )
}

// ── Manual Override Modal ─────────────────────────────────────────────────────
interface EditableStop {
  fulfillmentId: string
  sequence: number
  latitude: string
  longitude: string
  handlingInstructions: string
  status: string
  estimatedArrivalTime: string
  actualArrivalTime: string
}

function ManualOverrideModal({ manifest, onClose, onSaved }: {
  manifest: any; onClose: () => void; onSaved: () => void
}) {
  const [driverIdVal,  setDriverIdVal]  = useState<string>(manifest.driverId  ?? '')
  const [vehicleIdVal, setVehicleIdVal] = useState<string>(manifest.vehicleId ?? '')
  const [dateVal,      setDateVal]      = useState<string>(manifest.scheduledDate ?? '')
  const [drivers,  setDrivers]  = useState<any[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])

  const [stops, setStops] = useState<EditableStop[]>(() =>
    [...(manifest.stops ?? [])]
      .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
      .map(s => ({
        fulfillmentId:        s.fulfillmentId       ?? '',
        sequence:             s.sequence            ?? 0,
        latitude:             String(s.latitude     ?? ''),
        longitude:            String(s.longitude    ?? ''),
        handlingInstructions: s.handlingInstructions ?? '',
        status:               s.status              ?? 'PENDING',
        estimatedArrivalTime: s.estimatedArrivalTime ?? '',
        actualArrivalTime:    s.actualArrivalTime    ?? '',
      }))
  )
  const [saving, setSaving] = useState(false)
  const [err,    setErr]    = useState('')

  useEffect(() => {
    Promise.all([
      carrierService.getAvailableDrivers(),
      carrierService.getAvailableVehicles(),
    ]).then(([d, v]) => {
      setDrivers(d.data ?? [])
      setVehicles(v.data ?? [])
    }).catch(() => {})
  }, [])

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= stops.length) return
    const next = [...stops];
    [next[i], next[j]] = [next[j], next[i]]
    setStops(next)
  }

  const updateStop = (i: number, field: keyof EditableStop, val: string) =>
    setStops(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: val } : s))

  const submit = async () => {
    setSaving(true); setErr('')
    try {
      const detailsChanged =
        driverIdVal  !== (manifest.driverId  ?? '') ||
        vehicleIdVal !== (manifest.vehicleId ?? '') ||
        dateVal      !== (manifest.scheduledDate ?? '')

      if (detailsChanged) {
        const body: Record<string, any> = {}
        if (driverIdVal  !== (manifest.driverId  ?? '')) body.driverId      = driverIdVal
        if (vehicleIdVal !== (manifest.vehicleId ?? '')) body.vehicleId     = vehicleIdVal
        if (dateVal      !== (manifest.scheduledDate ?? '')) body.scheduledDate = dateVal
        await manifestService.updateDetails(manifest.manifestId, body)
      }

      const payload = stops.map((s, idx) => ({
        fulfillmentId:        s.fulfillmentId,
        sequence:             idx + 1,
        latitude:             parseFloat(s.latitude)  || 0,
        longitude:            parseFloat(s.longitude) || 0,
        handlingInstructions: s.handlingInstructions,
        status:               s.status,
        estimatedArrivalTime: s.estimatedArrivalTime || null,
        actualArrivalTime:    s.actualArrivalTime    || null,
      }))
      await manifestService.overrideStops(manifest.manifestId, payload)
      toast.success('Route override applied')
      onSaved()
    } catch (e: unknown) {
      setErr(getErrorMessage(e)); toast.error(getErrorMessage(e))
    } finally { setSaving(false) }
  }

  const fieldCls = "w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-400"
  const selCls   = `${fieldCls} cursor-pointer`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        <div className="bg-indigo-700 px-6 py-4 rounded-t-2xl flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-white font-semibold text-sm">Manual Route Override</h3>
            <p className="text-indigo-200 text-xs mt-0.5 font-mono">{manifest.manifestId}</p>
          </div>
          <button onClick={onClose} className="text-indigo-200 hover:text-white"><XIcon /></button>
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-6">
          <ErrorBanner message={err} onDismiss={() => setErr('')} />

          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Manifest Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-500 text-[10px] font-semibold mb-1.5 uppercase tracking-wide">Driver</label>
                <select value={driverIdVal} onChange={e => setDriverIdVal(e.target.value)} className={selCls}>
                  <option value={manifest.driverId ?? ''}>
                    {manifest.driverId ? `${manifest.driverId} (current)` : '— keep current —'}
                  </option>
                  {drivers
                    .filter(d => d.driverId !== manifest.driverId)
                    .map(d => (
                      <option key={d.driverId} value={d.driverId}>
                        {d.name ? `${d.name} (${d.driverId})` : d.driverId}
                      </option>
                    ))}
                </select>
                {drivers.length === 0 && (
                  <p className="text-amber-600 text-[10px] mt-1">No available drivers found</p>
                )}
              </div>

              <div>
                <label className="block text-slate-500 text-[10px] font-semibold mb-1.5 uppercase tracking-wide">Vehicle</label>
                <select value={vehicleIdVal} onChange={e => setVehicleIdVal(e.target.value)} className={selCls}>
                  <option value={manifest.vehicleId ?? ''}>
                    {manifest.vehicleId ? `${manifest.vehicleId} (current)` : '— keep current —'}
                  </option>
                  {vehicles
                    .filter(v => v.vehicleId !== manifest.vehicleId)
                    .map(v => (
                      <option key={v.vehicleId} value={v.vehicleId}>
                        {v.vehicleId}{v.capacityKg ? ` · ${v.capacityKg} kg` : ''}
                      </option>
                    ))}
                </select>
                {vehicles.length === 0 && (
                  <p className="text-amber-600 text-[10px] mt-1">No available vehicles found</p>
                )}
              </div>

              <div>
                <label className="block text-slate-500 text-[10px] font-semibold mb-1.5 uppercase tracking-wide">Scheduled Date</label>
                <input type="date" value={dateVal} onChange={e => setDateVal(e.target.value)} className={fieldCls} />
              </div>
            </div>
            <p className="text-slate-400 text-[10px] mt-2">Driver/Vehicle lists show only available (active) resources. Saves as MANUALLY_OPTIMIZED.</p>
          </div>

          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">
              Stop Sequence & Coordinates — {stops.length} stops
            </p>
            <p className="text-slate-400 text-xs mb-3">Use arrows to reorder. Edit coordinates and handling notes inline.</p>
            <div className="space-y-3">
              {stops.map((stop, i) => (
                <div key={stop.fulfillmentId} className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                  <div className="flex items-center gap-2 px-3 py-2 bg-white border-b border-slate-100">
                    <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs flex items-center justify-center font-bold shrink-0">{i + 1}</span>
                    <span className="font-mono text-xs text-blue-700 flex-1 truncate">{stop.fulfillmentId}</span>
                    <StatusPill status={stop.status?.toUpperCase() === 'COMPLETED' ? 'success' : 'pending'} label={stop.status} />
                    <div className="flex flex-col gap-0.5 shrink-0">
                      <button onClick={() => move(i, -1)} disabled={i === 0}
                        className="p-0.5 rounded text-slate-400 hover:text-indigo-600 disabled:opacity-30 transition">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                        </svg>
                      </button>
                      <button onClick={() => move(i, 1)} disabled={i === stops.length - 1}
                        className="p-0.5 rounded text-slate-400 hover:text-indigo-600 disabled:opacity-30 transition">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 px-3 py-2.5">
                    <div>
                      <label className="block text-slate-400 text-[10px] mb-1">Latitude</label>
                      <input type="number" step="any" value={stop.latitude}
                        onChange={e => updateStop(i, 'latitude', e.target.value)}
                        placeholder="13.08" className={fieldCls} />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-[10px] mb-1">Longitude</label>
                      <input type="number" step="any" value={stop.longitude}
                        onChange={e => updateStop(i, 'longitude', e.target.value)}
                        placeholder="80.27" className={fieldCls} />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-slate-400 text-[10px] mb-1">Handling Instructions</label>
                      <input value={stop.handlingInstructions}
                        onChange={e => updateStop(i, 'handlingInstructions', e.target.value)}
                        placeholder="Fragile, leave at door…" className={fieldCls} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex gap-3 shrink-0">
          <button onClick={onClose}
            className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
            Cancel
          </button>
          <button onClick={submit} disabled={saving}
            className="flex-1 py-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-medium disabled:opacity-60 transition">
            {saving ? 'Saving…' : 'Apply Override'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Generate Manifest Form ────────────────────────────────────────────────────
interface OrderRow { fulfillmentId: string; lat: string; lng: string; weight: string; deliveryWindowStart: string }
const emptyOrder = (): OrderRow => ({ fulfillmentId: '', lat: '', lng: '', weight: '', deliveryWindowStart: '' })

function GenerateForm({ onGenerated }: { onGenerated: () => void }) {
  const [depots, setDepots] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [depotId, setDepotId] = useState('')
  const [driverId, setDriverId] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().slice(0, 10))
  const [maxCapacityKg, setMaxCapacityKg] = useState('3500')
  const [orderRows, setOrderRows] = useState<OrderRow[]>([emptyOrder()])
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [success, setSuccess] = useState('')

  const [showPicker,     setShowPicker]     = useState(false)
  const [pendingFuls,    setPendingFuls]    = useState<any[]>([])
  const [pickerLoading,  setPickerLoading]  = useState(false)
  const [pickerErr,      setPickerErr]      = useState('')
  const [pickerSearch,   setPickerSearch]   = useState('')
  const [selectedFulIds, setSelectedFulIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    Promise.all([
      managerService.getAllDepots(),
      carrierService.getAvailableDrivers(),
      carrierService.getAvailableVehicles(),
    ]).then(([d, dr, v]) => {
      setDepots(d.data ?? [])
      setDrivers(dr.data ?? [])
      setVehicles(v.data ?? [])
    }).catch(() => {})
  }, [])

  const loadPendingFulfillments = async () => {
    setPickerLoading(true); setPickerErr('')
    try {
      const [fulRes, bookingsRes, manifestRes] = await Promise.allSettled([
        managerService.getAllFulfillments('PENDING'),
        pricingService.getAllBookings(),
        manifestService.search(),
      ])

      const all: any[] = fulRes.status === 'fulfilled' && Array.isArray(fulRes.value.data) ? fulRes.value.data : []

      // 1. Exclude fulfillments already assigned to a non-cancelled carrier booking
      const carrierBookedIds = new Set<string>()
      if (bookingsRes.status === 'fulfilled') {
        const bookings: any[] = Array.isArray(bookingsRes.value.data) ? bookingsRes.value.data : []
        bookings.forEach(b => {
          if (b.fulfillmentId && (b.status ?? '').toUpperCase() !== 'CANCELLED') {
            carrierBookedIds.add(b.fulfillmentId)
          }
        })
      }

      // 2. Exclude fulfillments already present in any manifest stop (regardless of manifest status)
      const inManifestIds = new Set<string>()
      if (manifestRes.status === 'fulfilled') {
        const manifests: any[] = Array.isArray(manifestRes.value.data) ? manifestRes.value.data : []
        manifests.forEach(m => {
          (m.stops ?? []).forEach((s: any) => {
            if (s.fulfillmentId) inManifestIds.add(s.fulfillmentId)
          })
        })
      }

      const usedIds = new Set(orderRows.map(r => r.fulfillmentId).filter(Boolean))
      setPendingFuls(all.filter(f =>
        !usedIds.has(f.fulfillmentId) &&
        (f.status ?? '').toUpperCase() === 'PENDING' &&
        !carrierBookedIds.has(f.fulfillmentId) &&
        !inManifestIds.has(f.fulfillmentId)
      ))
    } catch (ex: unknown) {
      setPickerErr(getErrorMessage(ex))
    } finally { setPickerLoading(false) }
  }

  const togglePicker = () => {
    const next = !showPicker
    setShowPicker(next)
    if (next) { setSelectedFulIds(new Set()); loadPendingFulfillments() }
  }

  const toggleSelect = (id: string) =>
    setSelectedFulIds(prev => {
      const s = new Set(prev)
      s.has(id) ? s.delete(id) : s.add(id)
      return s
    })

  const addSelectedToOrders = () => {
    const toAdd = pendingFuls.filter(f => selectedFulIds.has(f.fulfillmentId))
    const newRows: OrderRow[] = toAdd.map(f => ({
      fulfillmentId: f.fulfillmentId,
      lat:  f.deliveryLat  != null ? String(f.deliveryLat)  : '',
      lng:  f.deliveryLon  != null ? String(f.deliveryLon)  : '',
      weight: f.packageWeightKg != null ? String(f.packageWeightKg) : '',
      deliveryWindowStart: '',
    }))
    setOrderRows(prev => {
      const filled = prev.filter(r => r.fulfillmentId.trim())
      return [...filled, ...newRows, emptyOrder()]
    })
    setSelectedFulIds(new Set())
    setShowPicker(false)
  }

  const updateRow = (i: number, field: keyof OrderRow, val: string) =>
    setOrderRows(rows => rows.map((r, idx) => idx === i ? { ...r, [field]: val } : r))
  const addRow = () => setOrderRows(rows => [...rows, emptyOrder()])
  const removeRow = (i: number) => setOrderRows(rows => rows.length > 1 ? rows.filter((_, idx) => idx !== i) : rows)

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSaving(true); setErr(''); setSuccess('')
    if (!depotId)   { setErr('Depot is required.');   setSaving(false); return }
    if (!driverId)  { setErr('Driver is required.');  setSaving(false); return }
    if (!vehicleId) { setErr('Vehicle is required.'); setSaving(false); return }
    const orders = orderRows.filter(r => r.fulfillmentId.trim()).map(r => ({
      fulfillmentId: r.fulfillmentId.trim(),
      lat: Number(r.lat),
      lng: Number(r.lng),
      weight: Number(r.weight),
      deliveryWindowStart: r.deliveryWindowStart || undefined,
    }))
    if (orders.length === 0) { setErr('At least one order with a Fulfillment ID is required.'); setSaving(false); return }

    // Carrier booking guard
    try {
      const bookingChecks = await Promise.allSettled(
        orders.map(o => pricingService.getBookingsByFulfillment(o.fulfillmentId))
      )
      const blocked: string[] = []
      bookingChecks.forEach((result, idx) => {
        if (result.status === 'fulfilled') {
          const bookings: any[] = result.value.data ?? []
          const active = bookings.filter(b => !['CANCELLED', 'COMPLETED'].includes((b.status ?? '').toUpperCase()))
          if (active.length > 0) blocked.push(orders[idx].fulfillmentId)
        }
      })
      if (blocked.length > 0) {
        setErr(`Cannot create manifest — fulfillment(s) already assigned to a 3PL carrier booking: ${blocked.join(', ')}.\n\nTo fix: remove them from this manifest, or cancel the carrier booking first.`)
        setSaving(false); return
      }
    } catch { /* service down — proceed */ }

    // Fulfillment status guard
    try {
      const fulChecks = await Promise.allSettled(
        orders.map(o => managerService.getFulfillment(o.fulfillmentId))
      )
      const LOCKED = new Set(['OPTIMIZED', 'MANUALLY_OPTIMIZED', 'DISPATCHED', 'STARTED'])
      const inManifest: string[] = []
      fulChecks.forEach((result, idx) => {
        if (result.status === 'fulfilled') {
          const st = (result.value.data?.status ?? '').toUpperCase()
          if (LOCKED.has(st)) inManifest.push(orders[idx].fulfillmentId)
        }
      })
      if (inManifest.length > 0) {
        setErr(`Cannot create manifest — fulfillment(s) are already in an active manifest: ${inManifest.join(', ')}.`)
        setSaving(false); return
      }
    } catch { /* service down — proceed */ }

    try {
      await manifestService.generate({
        depotId: depotId ? Number(depotId) : undefined,
        vehicleId, driverId, scheduledDate,
        maxCapacityKg: Number(maxCapacityKg),
        orders,
      })
      setSuccess(`Manifest generated for driver ${driverId} with ${orders.length} order(s).`)
      toast.success(`Manifest generated — ${orders.length} order(s)`)
      setOrderRows([emptyOrder()])
      onGenerated()
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  const inputCls = "w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-slate-800 font-semibold text-sm mb-1">Generate New Manifest</h2>
      <p className="text-slate-400 text-xs mb-4">Fields marked <span className="text-red-400">*</span> are required.</p>
      <ErrorBanner message={err} onDismiss={() => setErr('')} />
      {success && <div className="mb-4 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{success}</div>}
      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-slate-500 text-xs font-medium mb-1.5">Depot <span className="text-red-400">*</span></label>
            <select value={depotId} onChange={e => setDepotId(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border text-slate-700 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${!depotId ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
              <option value="">— Select depot —</option>
              {depots.map(d => <option key={d.id ?? d.depotId} value={d.id ?? d.depotId}>{d.name ?? d.id}</option>)}
            </select>
            {depots.length === 0 && (
              <div className="mt-1.5 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs">
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
                No depots found — create a depot first in the Logistics Manager console
              </div>
            )}
          </div>
          <div>
            <label className="block text-slate-500 text-xs font-medium mb-1.5">Driver <span className="text-red-400">*</span></label>
            <select value={driverId} onChange={e => setDriverId(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border text-slate-700 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${!driverId ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
              <option value="">— Select driver —</option>
              {drivers.map(d => <option key={d.driverId} value={d.driverId}>{d.name ?? d.driverId}</option>)}
            </select>
            {drivers.length === 0 && (
              <div className="mt-1.5 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs">
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
                No available drivers — register new drivers in the Carrier Portal.
              </div>
            )}
          </div>
          <div>
            <label className="block text-slate-500 text-xs font-medium mb-1.5">Vehicle <span className="text-red-400">*</span></label>
            <select value={vehicleId} onChange={e => setVehicleId(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border text-slate-700 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${!vehicleId ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
              <option value="">— Select vehicle —</option>
              {vehicles.map(v => <option key={v.vehicleId} value={v.vehicleId}>{v.vehicleId}{v.capacityKg ? ` · ${v.capacityKg} kg` : ''}</option>)}
            </select>
            {vehicles.length === 0 && (
              <div className="mt-1.5 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs">
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
                No available vehicles — register new vehicles in the Carrier Portal.
              </div>
            )}
          </div>
          <div>
            <label className="block text-slate-500 text-xs font-medium mb-1.5">Scheduled Date</label>
            <input type="date" value={scheduledDate} onChange={e => setScheduledDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-slate-500 text-xs font-medium mb-1.5">Max Capacity (kg)</label>
            <input type="number" value={maxCapacityKg} onChange={e => setMaxCapacityKg(e.target.value)} min={1}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-slate-600 text-xs font-semibold uppercase tracking-wide">
              Orders <span className="text-red-400">*</span>
              <span className="ml-2 text-slate-400 font-normal normal-case">— {orderRows.filter(r => r.fulfillmentId.trim()).length} order(s)</span>
            </label>
            <div className="flex items-center gap-2">
              <button type="button" onClick={togglePicker}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition border ${
                  showPicker
                    ? 'bg-indigo-700 text-white border-indigo-700'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                }`}>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                </svg>
                Browse Pending
              </button>
              <button type="button" onClick={addRow}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-medium transition border border-blue-200">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Add Row
              </button>
            </div>
          </div>

          {showPicker && (
            <div className="mb-3 rounded-xl border border-indigo-200 bg-indigo-50/60 overflow-hidden">
              <div className="px-4 py-3 border-b border-indigo-100 flex items-center justify-between gap-3">
                <div>
                  <p className="text-indigo-800 text-xs font-semibold">Pending Fulfillments</p>
                  <p className="text-indigo-500 text-[10px] mt-0.5">Select orders to add. Weight and coordinates are auto-filled from delivery location.</p>
                </div>
                {selectedFulIds.size > 0 && (
                  <button type="button" onClick={addSelectedToOrders}
                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    Add {selectedFulIds.size} selected
                  </button>
                )}
              </div>
              <div className="px-4 py-2 border-b border-indigo-100">
                <input value={pickerSearch} onChange={e => setPickerSearch(e.target.value)}
                  placeholder="Filter by ID or zone…"
                  className="w-full px-3 py-1.5 rounded-lg border border-indigo-200 bg-white text-slate-700 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-400" />
              </div>
              {pickerErr && <div className="px-4 pt-2"><ErrorBanner message={pickerErr} onDismiss={() => setPickerErr('')} /></div>}
              {pickerLoading ? (
                <div className="px-4 py-6 text-center">
                  <SpinIcon />
                  <p className="text-indigo-400 text-xs mt-2">Loading pending fulfillments…</p>
                </div>
              ) : pendingFuls.length === 0 ? (
                <div className="px-4 py-6 text-center text-slate-400 text-xs">
                  No pending fulfillments available. Create them first in the Merchant Portal.
                </div>
              ) : (() => {
                const q = pickerSearch.trim().toLowerCase()
                const filtered = q
                  ? pendingFuls.filter(f =>
                      (f.fulfillmentId ?? '').toLowerCase().includes(q) ||
                      (f.serviceZoneId ?? '').toLowerCase().includes(q) ||
                      (f.orderId ?? '').toLowerCase().includes(q))
                  : pendingFuls
                return (
                  <div className="max-h-56 overflow-y-auto divide-y divide-indigo-100">
                    {filtered.map(f => {
                      const sel = selectedFulIds.has(f.fulfillmentId)
                      return (
                        <div key={f.fulfillmentId}
                          onClick={() => toggleSelect(f.fulfillmentId)}
                          className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition ${sel ? 'bg-indigo-100' : 'hover:bg-indigo-50'}`}>
                          <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ${sel ? 'bg-indigo-700 border-indigo-700' : 'border-slate-300 bg-white'}`}>
                            {sel && <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>}
                          </div>
                          <span className="font-mono text-xs font-bold text-indigo-700 shrink-0">{f.fulfillmentId}</span>
                          <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                            <div className="flex items-center gap-3 text-[10px] text-slate-500 flex-wrap">
                              {f.orderId       && <span>Order: <span className="font-mono text-slate-700">{f.orderId}</span></span>}
                              {f.serviceZoneId && <span>Zone: <span className="font-mono text-slate-700">{f.serviceZoneId}</span></span>}
                              {f.packageWeightKg != null && <span className="font-medium text-slate-700">{f.packageWeightKg} kg</span>}
                            </div>
                            {(f.deliveryAddress || (f.deliveryLat != null && f.deliveryLon != null)) && (
                              <div className="flex items-center gap-1 text-[10px]">
                                <svg className="w-3 h-3 text-emerald-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                                </svg>
                                {f.deliveryAddress && (
                                  <span className="text-slate-600 truncate max-w-[160px]" title={f.deliveryAddress}>{f.deliveryAddress}</span>
                                )}
                                {f.deliveryLat != null && f.deliveryLon != null && (
                                  <span className="text-emerald-600 font-mono shrink-0">
                                    {Number(f.deliveryLat).toFixed(4)}, {Number(f.deliveryLon).toFixed(4)}
                                    {' '}<span className="text-emerald-500 font-sans">· coords auto-fill ✓</span>
                                  </span>
                                )}
                                {f.deliveryLat == null && (
                                  <span className="text-amber-500 shrink-0">no coords — enter manually</span>
                                )}
                              </div>
                            )}
                            {!f.deliveryAddress && f.deliveryLat == null && (
                              <div className="flex items-center gap-1 text-[10px] text-amber-500">
                                <svg className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                                </svg>
                                No delivery location — enter lat/lng manually after adding
                              </div>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0">{f.createdAt ? new Date(f.createdAt).toLocaleDateString() : ''}</span>
                        </div>
                      )
                    })}
                  </div>
                )
              })()}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="grid grid-cols-[2fr_1fr_1fr_1fr_2fr_auto] bg-slate-50 border-b border-slate-200 px-3 py-2 gap-2">
              {['Fulfillment ID', 'Lat', 'Lng', 'Weight (kg)', 'Delivery Window', ''].map(h => (
                <span key={h} className="text-slate-500 text-[10px] font-semibold uppercase tracking-wide">{h}</span>
              ))}
            </div>
            <div className="divide-y divide-slate-100">
              {orderRows.map((row, i) => (
                <div key={i} className="grid grid-cols-[2fr_1fr_1fr_1fr_2fr_auto] gap-2 px-3 py-2 items-center">
                  <input value={row.fulfillmentId} onChange={e => updateRow(i, 'fulfillmentId', e.target.value)}
                    placeholder="FUL-001" className={inputCls} />
                  <input value={row.lat} onChange={e => updateRow(i, 'lat', e.target.value)}
                    type="number" step="any" placeholder="13.08" className={inputCls} />
                  <input value={row.lng} onChange={e => updateRow(i, 'lng', e.target.value)}
                    type="number" step="any" placeholder="80.27" className={inputCls} />
                  <input value={row.weight} onChange={e => updateRow(i, 'weight', e.target.value)}
                    type="number" step="any" placeholder="5.0" className={inputCls} />
                  <input value={row.deliveryWindowStart} onChange={e => updateRow(i, 'deliveryWindowStart', e.target.value)}
                    type="datetime-local" className={inputCls} />
                  <button type="button" onClick={() => removeRow(i)}
                    className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition">
                    <XIcon />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition disabled:opacity-60">
            {saving ? 'Generating…' : 'Generate Manifest'}
          </button>
        </div>
      </form>
    </div>
  )
}

// ── Manifests Tab ─────────────────────────────────────────────────────────────
export default function ManifestsTab({ manifests, exceptions, filterStatus, filterDriverId, filterDate, setFilterStatus, setFilterDriverId, setFilterDate, onRefresh, isAdmin }: {
  manifests: any[]; exceptions: any[]
  filterStatus: string; filterDriverId: string; filterDate: string
  setFilterStatus: (v: string) => void; setFilterDriverId: (v: string) => void; setFilterDate: (v: string) => void
  onRefresh: () => void; isAdmin: boolean
}) {
  const [expandedId,    setExpandedId]    = useState<any>(null)
  const [actionBusy,    setActionBusy]    = useState<Record<string, string>>({})
  const [actionErrors,  setActionErrors]  = useState<Record<string, string>>({})
  const [overrideManifest, setOverrideManifest] = useState<any>(null)

  const runAction = async (id: any, actionName: string, fn: () => Promise<any>) => {
    setActionBusy(b => ({ ...b, [id]: actionName }))
    setActionErrors(e => ({ ...e, [id]: '' }))
    try { await fn(); toast.success(`${actionName} completed`); onRefresh() }
    catch (e: unknown) { setActionErrors(prev => ({ ...prev, [id]: getErrorMessage(e) })); toast.error(getErrorMessage(e)) }
    finally { setActionBusy(b => { const n = { ...b }; delete n[id]; return n }) }
  }

  const downloadPdf = async (manifestId: any) => {
    setActionErrors(e => ({ ...e, [`pdf_${manifestId}`]: '' }))
    try {
      const res = await manifestService.exportPdf(manifestId)
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `manifest-${manifestId}.pdf`; a.click()
      URL.revokeObjectURL(url)
    } catch (e: unknown) {
      setActionErrors(prev => ({ ...prev, [`pdf_${manifestId}`]: getErrorMessage(e) }))
    }
  }

  return (
    <div className="space-y-6">
      {overrideManifest && (
        <ManualOverrideModal
          manifest={overrideManifest}
          onClose={() => setOverrideManifest(null)}
          onSaved={() => { setOverrideManifest(null); onRefresh() }}
        />
      )}

      <GenerateForm onGenerated={onRefresh} />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-slate-800 font-semibold text-sm">Manifests</h2>
              <p className="text-slate-400 text-xs mt-0.5">{manifests.length} result(s) · Expand a row to manage lifecycle actions</p>
            </div>
            <button onClick={onRefresh}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500">
              <option value="">All statuses</option>
              {STATUS_FLOW.map(s => <option key={s} value={s}>{s}</option>)}
              <option value="CANCELLED">CANCELLED</option>
              <option value="DELETED">DELETED</option>
            </select>
            <input value={filterDriverId} onChange={e => setFilterDriverId(e.target.value)}
              placeholder="Filter by Driver ID"
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-44" />
            <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" />
            {(filterStatus || filterDriverId || filterDate) && (
              <button onClick={() => { setFilterStatus(''); setFilterDriverId(''); setFilterDate('') }}
                className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 text-xs hover:bg-red-100 transition">
                Clear filters
              </button>
            )}
          </div>
        </div>

        {manifests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3 text-center px-6">
            <svg className="w-11 h-11 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
            </svg>
            <p className="text-slate-500 text-sm font-semibold">No manifests found</p>
            <p className="text-slate-400 text-xs max-w-xs">Use the form above to generate the first manifest, or adjust your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  {['Manifest ID', 'Driver', 'Vehicle', 'Stops', 'Distance', 'Scheduled', 'Status', ''].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {manifests.map((m) => {
                  const st         = m.status?.toUpperCase() ?? ''
                  const busy       = actionBusy[m.manifestId]
                  const errMsg     = actionErrors[m.manifestId]
                  const pdfErr     = actionErrors[`pdf_${m.manifestId}`]
                  const isExpanded = expandedId === m.manifestId
                  const isTerminal = st === 'COMPLETED' || st === 'CANCELLED' || st === 'DELETED'

                  const canDispatch       = st === 'OPTIMIZED' || st === 'MANUALLY_OPTIMIZED'
                  const canStartTrip      = st === 'DISPATCHED'
                  const canManualOverride = !isTerminal
                  const canCancel         = !isTerminal

                  return (
                    <Fragment key={m.manifestId}>
                      <tr className={`transition-colors cursor-pointer ${isExpanded ? 'bg-blue-50/60' : 'hover:bg-slate-50'}`}
                        onClick={() => setExpandedId(isExpanded ? null : m.manifestId)}>
                        <td className="px-5 py-3.5 font-mono text-xs text-blue-700 font-semibold break-all max-w-[160px]">
                          <div className="flex items-center gap-1.5">
                            <svg className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                            </svg>
                            {m.manifestId}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-slate-700 text-xs">
                          {m.driverId ? <span className="font-mono">{m.driverId}</span> : <span className="text-red-500 font-medium">No driver</span>}
                        </td>
                        <td className="px-5 py-3.5 text-slate-500 text-xs font-mono">{m.vehicleId ?? '—'}</td>
                        <td className="px-5 py-3.5">
                          <span className={`font-semibold ${(m.stops?.length ?? 0) === 0 ? 'text-red-500' : 'text-slate-700'}`}>{m.stops?.length ?? 0}</span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 text-xs">
                          {m.totalDistance != null ? `${parseFloat(String(m.totalDistance).replace(/[^0-9.]/g, ''))} km` : '—'}
                        </td>
                        <td className="px-5 py-3.5 text-slate-500 text-xs">{m.scheduledDate ?? '—'}</td>
                        <td className="px-5 py-3.5">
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
                        <td className="px-5 py-3.5">
                          <span className="text-xs text-slate-400">{isExpanded ? 'Collapse ▲' : 'Manage ▼'}</span>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr>
                          <td colSpan={8} className="bg-gradient-to-b from-blue-50/40 to-slate-50/60 border-t border-blue-100">
                            <div className="px-6 py-5 space-y-5">
                              {/* Status flow */}
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 flex-wrap">
                                {STATUS_FLOW.map((s, i, arr) => (
                                  <Fragment key={s}>
                                    <span className={`px-2 py-0.5 rounded font-semibold ${st === s ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-400'}`}>{s}</span>
                                    {i < arr.length - 1 && <span className="text-slate-300">→</span>}
                                  </Fragment>
                                ))}
                                {st === 'CANCELLED' && <span className="px-2 py-0.5 rounded font-semibold bg-red-100 text-red-600">CANCELLED</span>}
                              </div>

                              {/* Action bar */}
                              <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Lifecycle Actions</p>
                                <div className="flex flex-wrap gap-2">
                                  {canDispatch && (
                                    <ActionBtn
                                      onClick={() => runAction(m.manifestId, 'Dispatch', () => manifestService.dispatch(m.manifestId))}
                                      disabled={!!busy}
                                      color="bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-200"
                                      label={busy === 'Dispatch' ? 'Dispatching…' : 'Dispatch'}
                                      icon={busy === 'Dispatch' ? <SpinIcon /> : (
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                                        </svg>
                                      )}
                                    />
                                  )}
                                  {canStartTrip && (
                                    <ActionBtn
                                      onClick={() => runAction(m.manifestId, 'Start', () => manifestService.startTrip(m.manifestId))}
                                      disabled={!!busy}
                                      color="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-200"
                                      label={busy === 'Start' ? 'Starting…' : 'Start Trip'}
                                      icon={busy === 'Start' ? <SpinIcon /> : (
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                          <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
                                        </svg>
                                      )}
                                    />
                                  )}
                                  {canManualOverride && (
                                    <ActionBtn
                                      onClick={() => setOverrideManifest(m)}
                                      disabled={!!busy}
                                      color="bg-indigo-100 hover:bg-indigo-200 text-indigo-700 border border-indigo-200"
                                      label="Manual Override"
                                      icon={
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5L7.5 3m0 0L12 7.5M7.5 3v13.5m13.5 0L16.5 21m0 0L12 16.5m4.5 4.5V7.5" />
                                        </svg>
                                      }
                                    />
                                  )}
                                  <ActionBtn
                                    onClick={() => downloadPdf(m.manifestId)}
                                    disabled={false}
                                    color="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                                    label="Export PDF"
                                    icon={
                                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                                      </svg>
                                    }
                                  />
                                  {canCancel && (
                                    <ActionBtn
                                      onClick={() => runAction(m.manifestId, 'Cancel', () => manifestService.cancel(m.manifestId))}
                                      disabled={!!busy}
                                      color="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200"
                                      label={busy === 'Cancel' ? 'Cancelling…' : 'Cancel'}
                                      icon={busy === 'Cancel' ? <SpinIcon /> : <XIcon />}
                                    />
                                  )}
                                  {isAdmin && (
                                    <ActionBtn
                                      onClick={() => {
                                        if (window.confirm(`Delete manifest ${m.manifestId}? This cannot be undone.`)) {
                                          runAction(m.manifestId, 'Delete', () => manifestService.deleteManifest(m.manifestId))
                                        }
                                      }}
                                      disabled={!!busy}
                                      color="bg-rose-700 hover:bg-rose-800 text-white"
                                      label={busy === 'Delete' ? 'Deleting…' : 'Delete'}
                                      icon={busy === 'Delete' ? <SpinIcon /> : (
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                          <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                        </svg>
                                      )}
                                    />
                                  )}
                                </div>
                                {(errMsg || pdfErr) && (
                                  <div className="mt-2"><ErrorBanner message={errMsg || pdfErr} variant="error" /></div>
                                )}
                              </div>

                              {/* Stop sequence */}
                              <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                                  Stop Sequence — {(m.stops ?? []).length} stops
                                  {st === 'STARTED' && <span className="ml-2 text-emerald-600 font-semibold normal-case">· Trip in progress</span>}
                                </p>
                                {(m.stops ?? []).length === 0 ? (
                                  <p className="text-amber-600 text-xs bg-amber-50 rounded-lg px-4 py-2 border border-amber-200">
                                    No stops. Regenerate with valid orders.
                                  </p>
                                ) : (
                                  <div className="space-y-2">
                                    {[...(m.stops ?? [])].sort((a: any, b: any) => (a.sequence ?? 0) - (b.sequence ?? 0)).map((stop: any) => {
                                      const isStopDone  = stop.status?.toUpperCase() === 'COMPLETED'
                                      const stopExcs    = exceptions.filter(ex => ex.fulfillmentId === stop.fulfillmentId)
                                      const stopIsHub   = stopExcs.some(ex => (ex.suggestedAction ?? '').toUpperCase() === 'RETURN_TO_HUB')
                                      const stopIsEsc   = stopExcs.some(ex => (ex.status ?? '').toUpperCase() === 'ESCALATED')
                                      const stopHasFail = stopIsHub || stopIsEsc || stopExcs.length > 0
                                      const stopPillStatus = isStopDone ? 'success' : (stopIsHub || stopIsEsc) ? 'error' : stopHasFail ? 'warning' : 'pending'
                                      const stopPillLabel  = isStopDone ? 'COMPLETED' : stopIsHub ? 'RETURN TO HUB' : stopIsEsc ? 'ESCALATED' : stopHasFail ? `${stopExcs.length} EXCEPTION${stopExcs.length > 1 ? 'S' : ''}` : (stop.status ?? 'PENDING')
                                      const stopErr    = actionErrors[`stop_${stop.fulfillmentId}`]
                                      return (
                                        <div key={stop.fulfillmentId}
                                          className={`flex items-center gap-3 rounded-lg px-4 py-2.5 border shadow-sm ${isStopDone ? 'bg-emerald-50 border-emerald-200' : stopIsHub ? 'bg-red-50 border-red-200' : stopHasFail ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-200'}`}>
                                          <span className={`w-6 h-6 rounded-full text-xs flex items-center justify-center font-bold shrink-0 ${isStopDone ? 'bg-emerald-500 text-white' : stopIsHub ? 'bg-red-500 text-white' : stopHasFail ? 'bg-amber-500 text-white' : 'bg-slate-700 text-white'}`}>
                                            {isStopDone ? '✓' : stopIsHub ? '!' : stop.sequence}
                                          </span>
                                          <span className="font-mono text-xs text-blue-700 min-w-0 break-all flex-1">{stop.fulfillmentId}</span>
                                          <span className="text-slate-400 text-xs shrink-0">{stop.latitude}, {stop.longitude}</span>
                                          <span className="text-slate-500 text-xs shrink-0">ETA: {stop.estimatedArrivalTime ?? '—'}</span>
                                          <StatusPill status={stopPillStatus} label={stopPillLabel} />
                                          {stopErr && <span className="text-red-500 text-[10px] shrink-0">{stopErr}</span>}
                                        </div>
                                      )
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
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
