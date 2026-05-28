import { useState, useRef } from 'react'
import { managerService } from '../../../api/services/managerService'
import type { ZoneCheckResult } from '../../../api/services/managerService'
import { inp, lbl } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

function ZoneBadge({ result, checking }: { result: ZoneCheckResult | null; checking: boolean }) {
  if (checking) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
        <div className="w-3.5 h-3.5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin shrink-0" />
        <p className="text-slate-500 text-xs">Checking delivery coverage…</p>
      </div>
    )
  }
  if (!result) return null
  const cfg: Record<string, { bg: string; border: string; text: string; dot: string; icon: string }> = {
    IN_ZONE:           { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500', icon: 'M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    OUT_OF_ZONE:       { bg: 'bg-red-50',     border: 'border-red-200',     text: 'text-red-700',     dot: 'bg-red-500',     icon: 'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z' },
    CAPACITY_EXCEEDED: { bg: 'bg-amber-50',   border: 'border-amber-200',   text: 'text-amber-700',   dot: 'bg-amber-500',   icon: 'M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z' },
    INACTIVE_ZONE:     { bg: 'bg-slate-50',   border: 'border-slate-200',   text: 'text-slate-600',   dot: 'bg-slate-400',   icon: 'M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636' },
  }
  const c = cfg[result.outcomeCode] ?? cfg.OUT_OF_ZONE
  const messages: Record<string, string> = {
    IN_ZONE:           `We deliver to this area${result.zoneName ? ` (${result.zoneName})` : ''}.`,
    OUT_OF_ZONE:       'Sorry, we do not deliver to this location yet.',
    CAPACITY_EXCEEDED: `Delivery slots are full for this area${result.zoneName ? ` (${result.zoneName})` : ''}.`,
    INACTIVE_ZONE:     'This delivery zone is currently inactive.',
  }
  return (
    <div className={`flex items-start gap-2.5 px-3 py-2.5 rounded-lg border ${c.bg} ${c.border}`}>
      <svg className={`w-4 h-4 ${c.text} shrink-0 mt-0.5`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d={c.icon} />
      </svg>
      <div>
        <p className={`text-xs font-semibold ${c.text}`}>{messages[result.outcomeCode]}</p>
        {result.availableServiceLevels?.length > 0 && (
          <p className={`text-[11px] mt-0.5 ${c.text} opacity-80`}>
            Available speeds: {result.availableServiceLevels.join(', ')}
          </p>
        )}
      </div>
    </div>
  )
}

export default function PlaceOrderTab({ activeMerchants }: { activeMerchants: any[]; onOrderPlaced: () => void }) {
  const [form, setForm] = useState({
    orderId: '', merchantId: '', serviceLevel: 'STANDARD',
    productName: '',
    packageWeightKg: '', packageVolumeM3: '',
    deliveryWindowStart: '', deliveryWindowEnd: '',
    deliveryAddress: '', deliveryPostalCode: '', deliveryLat: '', deliveryLon: '',
  })
  const [saving,       setSaving]       = useState(false)
  const [result,       setResult]       = useState<any>(null)
  const [err,          setErr]          = useState('')
  const [zoneResult,   setZoneResult]   = useState<ZoneCheckResult | null>(null)
  const [zoneChecking, setZoneChecking] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handle = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    if (['deliveryPostalCode', 'deliveryLat', 'deliveryLon'].includes(name)) {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        const updated = { ...form, [name]: value }
        const postalCode = updated.deliveryPostalCode.trim()
        const lat = updated.deliveryLat ? Number(updated.deliveryLat) : undefined
        const lon = updated.deliveryLon ? Number(updated.deliveryLon) : undefined
        if (!postalCode && !(lat && lon)) { setZoneResult(null); return }
        setZoneChecking(true)
        managerService
          .zoneCheck({ postalCode: postalCode || undefined, lat, lon, deliveryWindowStart: updated.deliveryWindowStart || undefined })
          .then(r => { setZoneResult(r.data); setZoneChecking(false) })
          .catch(() => { setZoneResult(null); setZoneChecking(false) })
      }, 600)
    }
  }

  const generateOrderId = () => {
    const ts = Date.now().toString(36).toUpperCase()
    setForm(f => ({ ...f, orderId: `ORD-${ts}` }))
  }

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSaving(true); setErr(''); setResult(null)
    if ((form.deliveryLat && !form.deliveryLon) || (!form.deliveryLat && form.deliveryLon)) {
      setErr('Both Latitude and Longitude must be provided together.'); setSaving(false); return
    }
    try {
      const res = await managerService.placeCustomerOrder({
        orderId:            form.orderId,
        merchantId:         Number(form.merchantId),
        serviceLevel:       form.serviceLevel,
        productName:        form.productName || null,
        packageWeightKg:    Number(form.packageWeightKg),
        packageVolumeM3:    form.packageVolumeM3 ? Number(form.packageVolumeM3) : null,
        deliveryAddress:    form.deliveryAddress    || null,
        deliveryPostalCode: form.deliveryPostalCode || null,
        deliveryLat:        form.deliveryLat ? Number(form.deliveryLat) : null,
        deliveryLon:        form.deliveryLon ? Number(form.deliveryLon) : null,
        deliveryWindowStart:form.deliveryWindowStart || null,
        deliveryWindowEnd:  form.deliveryWindowEnd   || null,
        channel:            'REST',
        forceReview:        false,
      })
      setResult(res.data)
      setForm({
        orderId: '', merchantId: '', serviceLevel: 'STANDARD',
        productName: '',
        packageWeightKg: '', packageVolumeM3: '',
        deliveryWindowStart: '', deliveryWindowEnd: '',
        deliveryAddress: '', deliveryPostalCode: '', deliveryLat: '', deliveryLon: '',
      })
      setZoneResult(null)
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  const postalBorderCls = zoneResult
    ? zoneResult.outcomeCode === 'IN_ZONE'
      ? 'border-emerald-400 focus:ring-emerald-300'
      : zoneResult.outcomeCode === 'CAPACITY_EXCEEDED'
      ? 'border-amber-400 focus:ring-amber-300'
      : 'border-red-400 focus:ring-red-300'
    : ''

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-pink-50 to-rose-50">
          <h2 className="text-slate-800 font-semibold text-sm flex items-center gap-2">
            <svg className="w-4 h-4 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Place a New Order
          </h2>
          <p className="text-slate-400 text-xs mt-0.5">Fill in your delivery details and we'll handle the rest.</p>
        </div>

        <div className="p-6">
          {err && <div className="mb-4"><ErrorBanner message={err} onDismiss={() => setErr('')} /></div>}

          {result && (
            <div className="mb-6 rounded-xl bg-emerald-50 border border-emerald-200 overflow-hidden">
              <div className="px-5 py-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                  <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-emerald-800 font-semibold text-sm">Order placed successfully!</p>
                  <p className="text-emerald-600 text-xs mt-0.5">
                    {result.status === 'AWAITING_MERCHANT'
                      ? 'Your order has been sent to the merchant for stock confirmation. You can track its progress in the Track Shipments tab.'
                      : result.status === 'PENDING_REVIEW'
                      ? 'Your order is under review — our team will validate your delivery address shortly.'
                      : 'Your order has been received and is being processed.'}
                  </p>
                </div>
              </div>
              <div className="mx-5 mb-4 flex items-center gap-3 px-4 py-2.5 bg-white rounded-lg border border-emerald-200">
                <div>
                  <p className="text-slate-400 text-[10px] font-semibold uppercase">Order Reference</p>
                  <p className="font-mono text-base font-bold text-pink-700 tracking-wide">{result.fulfillmentId}</p>
                </div>
                <button type="button"
                  onClick={() => navigator.clipboard?.writeText(result.fulfillmentId)}
                  title="Copy order reference"
                  className="ml-auto p-1.5 rounded text-slate-400 hover:text-pink-600 hover:bg-pink-50 transition">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          <form onSubmit={submit} className="space-y-5">
            {/* Order ID + Merchant row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={lbl}>Order Reference <span className="text-red-400">*</span></label>
                <div className="flex gap-2">
                  <input name="orderId" value={form.orderId} onChange={handle} required
                    placeholder="ORD-12345" className={`${inp} flex-1`} />
                  <button type="button" onClick={generateOrderId}
                    title="Auto-generate"
                    className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium transition shrink-0">
                    Auto
                  </button>
                </div>
              </div>
              <div>
                <label className={lbl}>Merchant / Store <span className="text-red-400">*</span></label>
                <select name="merchantId" value={form.merchantId} onChange={handle} required className={inp}>
                  <option value="">Choose a store…</option>
                  {activeMerchants.map(m => (
                    <option key={m.id ?? m.merchantId} value={m.id ?? m.merchantId}>{m.name ?? m.id}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Product name */}
            <div>
              <label className={lbl}>Product / Item Name <span className="text-slate-400 font-normal">(optional)</span></label>
              <input name="productName" value={form.productName} onChange={handle}
                placeholder="e.g. Mobile Phone, Apparel, Electronics"
                className={inp} />
            </div>

            {/* Service level + Weight */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={lbl}>Delivery Speed</label>
                <select name="serviceLevel" value={form.serviceLevel} onChange={handle} className={inp}>
                  <option value="STANDARD">Standard</option>
                  <option value="PRIORITY">Priority</option>
                  <option value="EXPRESS">Express</option>
                  <option value="SAME_DAY">Same Day</option>
                </select>
              </div>
              <div>
                <label className={lbl}>Package Weight (kg) <span className="text-red-400">*</span></label>
                <input name="packageWeightKg" type="number" step="0.01" value={form.packageWeightKg}
                  onChange={handle} required placeholder="2.5" className={inp} />
              </div>
              <div>
                <label className={lbl}>Volume (m³) <span className="text-slate-400 font-normal">(optional)</span></label>
                <input name="packageVolumeM3" type="number" step="0.001" value={form.packageVolumeM3}
                  onChange={handle} placeholder="0.010" className={inp} />
              </div>
            </div>

            {/* Delivery windows */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={lbl}>Preferred Delivery From</label>
                <input name="deliveryWindowStart" type="datetime-local" value={form.deliveryWindowStart} onChange={handle} className={inp} />
              </div>
              <div>
                <label className={lbl}>Preferred Delivery By</label>
                <input name="deliveryWindowEnd" type="datetime-local" value={form.deliveryWindowEnd} onChange={handle} className={inp} />
              </div>
            </div>

            {/* Delivery address section */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
              <p className="text-slate-600 text-xs font-semibold uppercase tracking-wide flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                </svg>
                Delivery Address
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={lbl}>Full Street Address</label>
                  <input name="deliveryAddress" value={form.deliveryAddress} onChange={handle}
                    placeholder="12, Main Street, City — 600001" className={inp} />
                </div>
                <div>
                  <label className={lbl}>
                    PIN / Postal Code
                    <span className="ml-1.5 text-pink-500 font-normal">(used for zone check)</span>
                  </label>
                  <input name="deliveryPostalCode" value={form.deliveryPostalCode} onChange={handle}
                    placeholder="600001"
                    className={`${inp} ${postalBorderCls}`} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={lbl}>Latitude</label>
                    <input name="deliveryLat" type="number" step="any" value={form.deliveryLat} onChange={handle}
                      placeholder="13.0478" className={inp} />
                  </div>
                  <div>
                    <label className={lbl}>Longitude</label>
                    <input name="deliveryLon" type="number" step="any" value={form.deliveryLon} onChange={handle}
                      placeholder="80.2536" className={inp} />
                  </div>
                </div>
              </div>

              {/* Live zone check */}
              <ZoneBadge result={zoneResult} checking={zoneChecking} />

              {(zoneResult?.outcomeCode === 'OUT_OF_ZONE' || zoneResult?.outcomeCode === 'INACTIVE_ZONE') && (
                <p className="text-amber-700 text-xs bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Your address is outside our standard delivery area. You can still place the order — the merchant will confirm if delivery is possible.
                </p>
              )}
            </div>

            {/* Submit */}
            <div className="flex items-center justify-end gap-3">
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 disabled:cursor-not-allowed transition">
                {saving ? (
                  <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Placing Order…</>
                ) : (
                  <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                  </svg>Place Order</>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
