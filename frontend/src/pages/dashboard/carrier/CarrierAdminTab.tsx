import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { carrierService } from '../../../api/services/carrierService'
import { pricingService } from '../../../api/services/pricingService'
import { inp, lbl, BOOKING_STATUSES, JsonChips, ModalShell, settlementStatusCls } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── KV Builder ────────────────────────────────────────────────────────────────
type KVPair = { key: string; value: string }

function kvToJson(pairs: KVPair[]): string {
  const obj: Record<string, string> = {}
  for (const { key, value } of pairs) {
    if (key.trim()) obj[key.trim()] = value
  }
  return JSON.stringify(obj)
}

function kvToObj(pairs: KVPair[]): Record<string, string> {
  const obj: Record<string, string> = {}
  for (const { key, value } of pairs) {
    if (key.trim()) obj[key.trim()] = value
  }
  return obj
}

function jsonToKV(json: string): KVPair[] {
  try {
    const obj = JSON.parse(json || '{}')
    const entries = Object.entries(obj)
    return entries.length > 0
      ? entries.map(([key, value]) => ({ key, value: String(value) }))
      : [{ key: '', value: '' }]
  } catch { return [{ key: '', value: '' }] }
}

function KVBuilder({ label, pairs, onChange }: {
  label: string; pairs: KVPair[]; onChange: (p: KVPair[]) => void
}) {
  const addRow    = () => onChange([...pairs, { key: '', value: '' }])
  const removeRow = (i: number) => onChange(pairs.filter((_, idx) => idx !== i))
  const updateRow = (i: number, field: 'key' | 'value', val: string) => {
    const next = [...pairs]; next[i] = { ...next[i], [field]: val }; onChange(next)
  }
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className={lbl}>{label}</label>
        <button type="button" onClick={addRow} className="text-xs text-violet-600 hover:text-violet-800 font-medium">+ Add field</button>
      </div>
      <div className="space-y-1.5">
        {pairs.map((pair, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input placeholder="key" value={pair.key} onChange={e => updateRow(i, 'key', e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-400 text-slate-700 font-mono" />
            <input placeholder="value" value={pair.value} onChange={e => updateRow(i, 'value', e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-400 text-slate-700" />
            <button type="button" onClick={() => removeRow(i)} className="text-slate-300 hover:text-red-400 transition shrink-0">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
        {pairs.length === 0 && <p className="text-slate-300 text-xs italic px-1">No fields — click + Add field</p>}
      </div>
    </div>
  )
}

// ── Carrier Modal ──────────────────────────────────────────────────────────────
const CARRIER_STATUSES = ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING']

function CarrierModal({ carrier, onClose, onSaved }: {
  carrier?: any; onClose: () => void; onSaved: () => void
}) {
  const isEdit = !!carrier
  const [carrierId,     setCarrierId]     = useState(carrier?.carrierId ?? '')
  const [name,          setName]          = useState(carrier?.name ?? '')
  const [maxWeightKg,   setMaxWeightKg]   = useState(String(carrier?.maxWeightKg ?? ''))
  const [userId,        setUserId]        = useState(carrier?.userId != null ? String(carrier.userId) : '')
  const [contractPairs, setContractPairs] = useState<KVPair[]>(jsonToKV(carrier?.contractTermsJson ?? '{}'))
  const [zonesPairs,    setZonesPairs]    = useState<KVPair[]>(jsonToKV(carrier?.allowedZonesJson   ?? '{}'))
  const [saving,        setSaving]        = useState(false)
  const [err,           setErr]           = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      const body: Record<string, any> = {
        carrierId:         isEdit ? carrier.carrierId : carrierId,
        name,
        maxWeightKg:       maxWeightKg ? Number(maxWeightKg) : undefined,
        userId:            userId      ? Number(userId)      : undefined,
        contractTermsJson: kvToJson(contractPairs),
        allowedZonesJson:  kvToJson(zonesPairs),
      }
      if (isEdit) { await carrierService.update(carrier.carrierId, body); toast.success('Carrier updated') }
      else        { await carrierService.create(body); toast.success('Carrier created') }
      onSaved()
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  return (
    <ModalShell title={isEdit ? `Edit Carrier — ${carrier.carrierId}` : 'Add Carrier'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={err} onDismiss={() => setErr('')} />
        {!isEdit && (
          <div>
            <label className={lbl}>Carrier ID <span className="text-red-400">*</span></label>
            <input value={carrierId} onChange={e => setCarrierId(e.target.value)} required
              placeholder="e.g. DELHIVERY" className={`${inp} uppercase`} />
          </div>
        )}
        <div>
          <label className={lbl}>Carrier Name <span className="text-red-400">*</span></label>
          <input value={name} onChange={e => setName(e.target.value)} required
            placeholder="e.g. Delhivery Express" className={inp} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={lbl}>Max Weight (kg)</label>
            <input type="number" step="any" value={maxWeightKg} onChange={e => setMaxWeightKg(e.target.value)}
              placeholder="50" className={inp} />
          </div>
          <div>
            <label className={lbl}>Linked User ID</label>
            <input type="number" value={userId} onChange={e => setUserId(e.target.value)}
              placeholder="e.g. 7" className={inp} />
          </div>
        </div>
        <KVBuilder label="Contract Terms" pairs={contractPairs} onChange={setContractPairs} />
        <KVBuilder label="Allowed Zones" pairs={zonesPairs} onChange={setZonesPairs} />
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
          <button type="submit" disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-violet-700 hover:bg-violet-800 text-white rounded-lg transition disabled:opacity-50">
            {saving ? (isEdit ? 'Saving…' : 'Creating…') : (isEdit ? 'Save Changes' : 'Create Carrier')}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

// ── Delete Confirm Modal ───────────────────────────────────────────────────────
function DeleteModal({ title, message, onCancel, onConfirm, deleting }: {
  title: string; message: string; onCancel: () => void; onConfirm: () => void; deleting: boolean
}) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
            <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-slate-800">{title}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onCancel} disabled={deleting}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition disabled:opacity-50">Cancel</button>
          <button onClick={onConfirm} disabled={deleting}
            className="px-4 py-2 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg transition disabled:opacity-50">
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Pricing Rule Modal ─────────────────────────────────────────────────────────
function PricingRuleModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name,          setName]          = useState('')
  const [priority,      setPriority]      = useState('1')
  const [effectiveFrom, setEffectiveFrom] = useState('')
  const [effectiveTo,   setEffectiveTo]   = useState('')
  const [condPairs,     setCondPairs]     = useState<KVPair[]>([{ key: '', value: '' }])
  const [calcType,      setCalcType]      = useState('FLAT')
  const [baseRate,      setBaseRate]      = useState('')
  const [perKgRate,     setPerKgRate]     = useState('')
  const [minCharge,     setMinCharge]     = useState('')
  const [maxCharge,     setMaxCharge]     = useState('')
  const [saving,        setSaving]        = useState(false)
  const [err,           setErr]           = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      const calculationJson: Record<string, any> = { type: calcType }
      if (baseRate)  calculationJson.baseRate  = Number(baseRate)
      if (perKgRate) calculationJson.perKgRate = Number(perKgRate)
      if (minCharge) calculationJson.minCharge = Number(minCharge)
      if (maxCharge) calculationJson.maxCharge = Number(maxCharge)
      await pricingService.createRule({
        name,
        priority:        Number(priority),
        conditionsJson:  kvToObj(condPairs),
        calculationJson,
        effectiveFrom:   effectiveFrom ? `${effectiveFrom}T00:00:00` : undefined,
        effectiveTo:     effectiveTo   ? `${effectiveTo}T23:59:59`   : undefined,
      })
      toast.success(`Rule "${name}" created`)
      onSaved()
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  return (
    <ModalShell title="Create Pricing Rule" sub="Define conditions and calculation logic" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={err} onDismiss={() => setErr('')} />
        <div>
          <label className={lbl}>Rule Name <span className="text-red-400">*</span></label>
          <input value={name} onChange={e => setName(e.target.value)} required
            placeholder="e.g. Metro Zone Rate" className={inp} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={lbl}>Priority</label>
            <input type="number" min="1" value={priority} onChange={e => setPriority(e.target.value)} className={inp} />
          </div>
          <div>
            <label className={lbl}>Calculation Type</label>
            <select value={calcType} onChange={e => setCalcType(e.target.value)} className={inp}>
              {['FLAT', 'PER_KG', 'TIERED', 'PERCENTAGE'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Effective From</label>
            <input type="date" value={effectiveFrom} onChange={e => setEffectiveFrom(e.target.value)} className={inp} />
          </div>
          <div>
            <label className={lbl}>Effective To</label>
            <input type="date" value={effectiveTo} onChange={e => setEffectiveTo(e.target.value)} className={inp} />
          </div>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 space-y-3">
          <p className="text-xs font-semibold text-slate-600">Calculation Parameters</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { l: 'Base Rate (₹)',  v: baseRate,  s: setBaseRate,  p: '50.00' },
              { l: 'Per Kg Rate (₹)',v: perKgRate, s: setPerKgRate, p: '5.00'  },
              { l: 'Min Charge (₹)', v: minCharge, s: setMinCharge, p: '30.00' },
              { l: 'Max Charge (₹)', v: maxCharge, s: setMaxCharge, p: '500.00'},
            ].map(({ l, v, s, p }) => (
              <div key={l}>
                <label className={lbl}>{l}</label>
                <input type="number" step="any" value={v} onChange={e => s(e.target.value)} placeholder={p} className={inp} />
              </div>
            ))}
          </div>
        </div>
        <KVBuilder label="Conditions (zone, weight range, carrier…)" pairs={condPairs} onChange={setCondPairs} />
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
          <button type="submit" disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-violet-700 hover:bg-violet-800 text-white rounded-lg transition disabled:opacity-50">
            {saving ? 'Creating…' : 'Create Rule'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

// ── Booking Modal ──────────────────────────────────────────────────────────────
function BookingModal({ carriers, onClose, onSaved }: {
  carriers: any[]; onClose: () => void; onSaved: () => void
}) {
  const [carrierId,     setCarrierId]     = useState('')
  const [fulfillmentId, setFulfillmentId] = useState('')
  const [externalRef,   setExternalRef]   = useState('')
  const [bookedAt,      setBookedAt]      = useState('')
  const [status,        setStatus]        = useState('CONFIRMED')
  const [feeAmount,     setFeeAmount]     = useState('')
  const [currency,      setCurrency]      = useState('INR')
  const [saving,        setSaving]        = useState(false)
  const [err,           setErr]           = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      await pricingService.createBooking({
        carrierId,
        fulfillmentId,
        externalRef: externalRef || undefined,
        bookedAt:    bookedAt ? `${bookedAt}T00:00:00` : undefined,
        status,
        feeAmount:   feeAmount ? Number(feeAmount) : undefined,
        currency:    currency || 'INR',
      })
      toast.success('Carrier booking created')
      onSaved()
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  return (
    <ModalShell title="Create Carrier Booking" sub="Manually assign a carrier to a fulfilment" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={err} onDismiss={() => setErr('')} />
        <div>
          <label className={lbl}>Carrier <span className="text-red-400">*</span></label>
          <select value={carrierId} onChange={e => setCarrierId(e.target.value)} required className={inp}>
            <option value="">Select carrier…</option>
            {carriers.map(c => (
              <option key={c.carrierId} value={c.carrierId}>{c.carrierId} — {c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={lbl}>Fulfilment ID <span className="text-red-400">*</span></label>
          <input value={fulfillmentId} onChange={e => setFulfillmentId(e.target.value)} required
            placeholder="e.g. FL-12345" className={`${inp} font-mono`} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={lbl}>Status</label>
            <select value={status} onChange={e => setStatus(e.target.value)} className={inp}>
              {BOOKING_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Booked At</label>
            <input type="date" value={bookedAt} onChange={e => setBookedAt(e.target.value)} className={inp} />
          </div>
          <div>
            <label className={lbl}>Fee Amount</label>
            <input type="number" step="any" value={feeAmount} onChange={e => setFeeAmount(e.target.value)}
              placeholder="250.00" className={inp} />
          </div>
          <div>
            <label className={lbl}>Currency</label>
            <input value={currency} onChange={e => setCurrency(e.target.value)} placeholder="INR" className={inp} />
          </div>
        </div>
        <div>
          <label className={lbl}>AWB / External Ref</label>
          <input value={externalRef} onChange={e => setExternalRef(e.target.value)}
            placeholder="DELHIVERY-7823456" className={`${inp} font-mono`} />
        </div>
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
          <button type="submit" disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-violet-700 hover:bg-violet-800 text-white rounded-lg transition disabled:opacity-50">
            {saving ? 'Creating…' : 'Create Booking'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

// ── Return Modal ───────────────────────────────────────────────────────────────
function ReturnModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [fulfillmentId,     setFulfillmentId]     = useState('')
  const [pickupWindowStart, setPickupWindowStart] = useState('')
  const [pickupWindowEnd,   setPickupWindowEnd]   = useState('')
  const [saving,            setSaving]            = useState(false)
  const [err,               setErr]               = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      await pricingService.createReturn({
        fulfillmentId,
        pickupWindowStart: pickupWindowStart || undefined,
        pickupWindowEnd:   pickupWindowEnd   || undefined,
      })
      toast.success('Return request submitted')
      onSaved()
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  return (
    <ModalShell title="Create Return Request" sub="Initiate reverse logistics for a fulfilment" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={err} onDismiss={() => setErr('')} />
        <div>
          <label className={lbl}>Fulfilment ID <span className="text-red-400">*</span></label>
          <input value={fulfillmentId} onChange={e => setFulfillmentId(e.target.value)} required
            placeholder="e.g. FL-12345" className={`${inp} font-mono`} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={lbl}>Pickup Window Start</label>
            <input type="datetime-local" value={pickupWindowStart} onChange={e => setPickupWindowStart(e.target.value)} className={inp} />
          </div>
          <div>
            <label className={lbl}>Pickup Window End</label>
            <input type="datetime-local" value={pickupWindowEnd} onChange={e => setPickupWindowEnd(e.target.value)} className={inp} />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
          <button type="submit" disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-violet-700 hover:bg-violet-800 text-white rounded-lg transition disabled:opacity-50">
            {saving ? 'Submitting…' : 'Request Return'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

// ── Inspection Modal ───────────────────────────────────────────────────────────
const INSPECTION_STATUSES = ['INSPECTED', 'RESTOCKED', 'REFUNDED', 'SCRAPPED']

function InspectionModal({ ret, onClose, onSaved }: {
  ret: any; onClose: () => void; onSaved: () => void
}) {
  const [resultPairs, setResultPairs] = useState<KVPair[]>([{ key: 'condition', value: 'Good' }])
  const [status,      setStatus]      = useState('INSPECTED')
  const [saving,      setSaving]      = useState(false)
  const [err,         setErr]         = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      await pricingService.inspectReturn(ret.returnId ?? ret.id, {
        resultJson: kvToJson(resultPairs),
        status,
      })
      toast.success('Inspection saved')
      onSaved()
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  return (
    <ModalShell
      title="Record Inspection"
      sub={`Return #${ret.returnId ?? ret.id} · Fulfilment: ${ret.fulfillmentId}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={err} onDismiss={() => setErr('')} />
        <div>
          <label className={lbl}>Disposition <span className="text-red-400">*</span></label>
          <select value={status} onChange={e => setStatus(e.target.value)} className={inp}>
            {INSPECTION_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <KVBuilder label="Inspection Result" pairs={resultPairs} onChange={setResultPairs} />
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
          <button type="submit" disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-violet-700 hover:bg-violet-800 text-white rounded-lg transition disabled:opacity-50">
            {saving ? 'Saving…' : 'Save Inspection'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

// ── Carrier Admin Tab ──────────────────────────────────────────────────────────
export default function CarrierAdminTab({ carriers: initCarriers, onRefresh }: { carriers: any[]; onRefresh: () => void }) {
  const [carriers,      setCarriers]      = useState<any[]>(initCarriers)
  const [rules,         setRules]         = useState<any[]>([])
  const [returns,       setReturns]       = useState<any[]>([])
  const [loading,       setLoading]       = useState(true)

  const [carrierModal,   setCarrierModal]   = useState<'create' | 'edit' | null>(null)
  const [editingCarrier, setEditingCarrier] = useState<any>(null)
  const [deleteTarget,   setDeleteTarget]   = useState<any>(null)
  const [deleting,       setDeleting]       = useState(false)
  const [ruleModal,      setRuleModal]      = useState(false)
  const [bookingModal,   setBookingModal]   = useState(false)
  const [returnModal,    setReturnModal]    = useState(false)
  const [inspectTarget,  setInspectTarget]  = useState<any>(null)

  const [statusEdits,  setStatusEdits]  = useState<Record<string, string>>({})
  const [savingStatus, setSavingStatus] = useState<string | null>(null)

  const [returnSearch, setReturnSearch] = useState('')

  const [auditCarrier, setAuditCarrier] = useState('')
  const [auditSettles, setAuditSettles] = useState<any[]>([])
  const [auditLoad,    setAuditLoad]    = useState(false)

  const loadAdmin = useCallback(async () => {
    setLoading(true)
    try {
      const [rRes, retRes, cRes] = await Promise.allSettled([
        pricingService.getAllRules(),
        pricingService.getAllReturns(),
        carrierService.getAll(),
      ])
      setRules(rRes.status === 'fulfilled'   ? (Array.isArray(rRes.value.data)   ? rRes.value.data   : []) : [])
      setReturns(retRes.status === 'fulfilled' ? (Array.isArray(retRes.value.data) ? retRes.value.data : []) : [])
      setCarriers(cRes.status === 'fulfilled'  ? (cRes.value.data ?? initCarriers) : initCarriers)
    } finally { setLoading(false) }
  }, [initCarriers])

  useEffect(() => { loadAdmin() }, [loadAdmin])

  const saveCarrierStatus = async (carrierId: string, status: string) => {
    setSavingStatus(carrierId)
    try {
      await carrierService.updateStatus(carrierId, status)
      setStatusEdits(p => { const n = { ...p }; delete n[carrierId]; return n })
      toast.success(`Carrier status updated to ${status}`)
      loadAdmin(); onRefresh()
    } catch (ex: unknown) {
      toast.error(getErrorMessage(ex))
    } finally { setSavingStatus(null) }
  }

  const deleteCarrier = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await carrierService.delete(deleteTarget.carrierId)
      toast.success(`Carrier "${deleteTarget.carrierId}" deleted`)
      setDeleteTarget(null)
      loadAdmin(); onRefresh()
    } catch (ex: unknown) {
      toast.error(getErrorMessage(ex))
    } finally { setDeleting(false) }
  }

  const loadAudit = async (cid: string) => {
    setAuditCarrier(cid); setAuditLoad(true)
    try {
      const res = await pricingService.getSettlementsByCarrier(cid)
      setAuditSettles(Array.isArray(res.data) ? res.data : [])
    } catch { setAuditSettles([]) }
    finally { setAuditLoad(false) }
  }

  const filteredReturns = returns.filter(r => {
    const q = returnSearch.trim().toLowerCase()
    return !q ||
      (r.fulfillmentId ?? '').toLowerCase().includes(q) ||
      String(r.returnId ?? r.id ?? '').includes(q)
  })

  const returnStatusCls = (s: string) => {
    const u = (s ?? '').toUpperCase()
    if (['REFUNDED', 'RESTOCKED'].includes(u)) return 'bg-emerald-100 text-emerald-700'
    if (u === 'SCRAPPED')  return 'bg-red-100 text-red-700'
    if (u === 'INSPECTED') return 'bg-blue-100 text-blue-700'
    return 'bg-amber-100 text-amber-700'
  }

  if (loading) return (
    <div className="flex items-center gap-2 justify-center py-16">
      <div className="w-5 h-5 border-2 border-slate-300 border-t-violet-500 rounded-full animate-spin" />
      <span className="text-slate-500 text-sm">Loading admin data…</span>
    </div>
  )

  return (
    <div className="space-y-10">
      {/* Modals */}
      {(carrierModal === 'create' || carrierModal === 'edit') && (
        <CarrierModal
          carrier={carrierModal === 'edit' ? editingCarrier : undefined}
          onClose={() => { setCarrierModal(null); setEditingCarrier(null) }}
          onSaved={() => { setCarrierModal(null); setEditingCarrier(null); loadAdmin(); onRefresh() }}
        />
      )}
      {deleteTarget && (
        <DeleteModal
          title={`Delete ${deleteTarget.carrierId}?`}
          message={`Permanently remove carrier "${deleteTarget.name ?? deleteTarget.carrierId}". This cannot be undone.`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={deleteCarrier}
          deleting={deleting}
        />
      )}
      {ruleModal    && <PricingRuleModal onClose={() => setRuleModal(false)}   onSaved={() => { setRuleModal(false);   loadAdmin() }} />}
      {bookingModal && <BookingModal carriers={carriers} onClose={() => setBookingModal(false)} onSaved={() => { setBookingModal(false); onRefresh() }} />}
      {returnModal  && <ReturnModal  onClose={() => setReturnModal(false)}  onSaved={() => { setReturnModal(false);  loadAdmin() }} />}
      {inspectTarget && (
        <InspectionModal ret={inspectTarget} onClose={() => setInspectTarget(null)} onSaved={() => { setInspectTarget(null); loadAdmin() }} />
      )}

      {/* 1. Carrier Registry */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold">Carrier Registry</h2>
            <p className="text-slate-400 text-xs mt-0.5">Manage carriers, statuses, contract terms, and allowed zones</p>
          </div>
          <button onClick={() => setCarrierModal('create')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add Carrier
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total',                value: carriers.length, color: 'text-slate-800' },
            { label: 'Active',               value: carriers.filter(c => (c.status ?? '').toUpperCase() === 'ACTIVE').length, color: 'text-emerald-600' },
            { label: 'Inactive / Suspended', value: carriers.filter(c => ['INACTIVE','SUSPENDED'].includes((c.status ?? '').toUpperCase())).length, color: 'text-red-500' },
          ].map(k => (
            <div key={k.label} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide">{k.label}</p>
              <p className={`text-2xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {carriers.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">No carriers registered yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Carrier ID','Name','Status','Max Weight','User ID','Contract Terms','Allowed Zones','Actions'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {carriers.map(c => {
                    const cid          = c.carrierId
                    const savedStatus  = (c.status ?? 'ACTIVE').toUpperCase()
                    const editedStatus = statusEdits[cid] ?? savedStatus
                    const isDirty      = editedStatus !== savedStatus
                    const isSaving     = savingStatus === cid
                    return (
                      <tr key={cid} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-bold text-violet-700 whitespace-nowrap">{cid}</td>
                        <td className="px-4 py-3 text-slate-700 font-medium whitespace-nowrap">{c.name ?? '—'}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <select value={editedStatus}
                              onChange={e => setStatusEdits(p => ({ ...p, [cid]: e.target.value }))}
                              className="text-xs px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-1 focus:ring-violet-500">
                              {CARRIER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                            {isDirty && (
                              <button onClick={() => saveCarrierStatus(cid, editedStatus)} disabled={isSaving}
                                className="text-[10px] px-2 py-1 rounded bg-violet-700 text-white font-semibold disabled:opacity-50 transition">
                                {isSaving ? '…' : 'Save'}
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                          {c.maxWeightKg != null ? `${c.maxWeightKg} kg` : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                          {c.userId != null ? `#${c.userId}` : <span className="text-slate-300 italic text-[10px]">unlinked</span>}
                        </td>
                        <td className="px-4 py-3 max-w-[180px]"><JsonChips value={c.contractTermsJson} accent="blue" /></td>
                        <td className="px-4 py-3 max-w-[160px]"><JsonChips value={c.allowedZonesJson} /></td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => { setEditingCarrier(c); setCarrierModal('edit') }}
                              className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition">Edit</button>
                            <button onClick={() => setDeleteTarget(c)}
                              className="text-xs px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition">Delete</button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* 2. Pricing Rules */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold">Pricing Rules</h2>
            <p className="text-slate-400 text-xs mt-0.5">Rate cards, calculation bands, and conditions applied to bookings</p>
          </div>
          <button onClick={() => setRuleModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Rule
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {rules.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">No pricing rules found. Create the first one above.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['ID','Name','Priority','Effective From','Effective To','Conditions','Calculation'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rules.map(r => (
                    <tr key={r.ruleId ?? r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-slate-400">{r.ruleId ?? r.id}</td>
                      <td className="px-4 py-3 text-slate-700 font-medium whitespace-nowrap">{r.name ?? '—'}</td>
                      <td className="px-4 py-3 text-center font-bold text-violet-700">{r.priority ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {r.effectiveFrom ? new Date(r.effectiveFrom).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {r.effectiveTo ? new Date(r.effectiveTo).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-3 max-w-[180px]"><JsonChips value={r.conditionsJson} /></td>
                      <td className="px-4 py-3 max-w-[200px]"><JsonChips value={r.calculationJson} accent="blue" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* 3. Carrier Bookings */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold">Create Carrier Booking</h2>
            <p className="text-slate-400 text-xs mt-0.5">Manually assign a carrier to a fulfilment with fee details</p>
          </div>
          <button onClick={() => setBookingModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Create Booking
          </button>
        </div>
        <div className="bg-violet-50 border border-violet-100 rounded-xl px-5 py-4 text-xs text-violet-700">
          Use the <strong>Invoices & Settlements</strong> tab to view all existing bookings and their statuses.
          This form creates a new booking for a specific carrier and fulfilment pair.
        </div>
      </section>

      {/* 4. Returns & Reverse Logistics */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold">Returns & Reverse Logistics</h2>
            <p className="text-slate-400 text-xs mt-0.5">Initiate return pickups, inspect items, and record disposition</p>
          </div>
          <button onClick={() => setReturnModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Request Return
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
            <div className="relative flex-1 max-w-xs">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none"
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input value={returnSearch} onChange={e => setReturnSearch(e.target.value)}
                placeholder="Search by fulfilment ID…"
                className="pl-7 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 w-full" />
            </div>
            <span className="text-slate-400 text-xs ml-auto">
              {filteredReturns.length} return{filteredReturns.length !== 1 ? 's' : ''}
            </span>
          </div>

          {returns.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">No returns found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Return ID','Fulfilment ID','Status','Pickup Window Start','Result','Actions'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReturns.map(r => (
                    <tr key={r.returnId ?? r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-slate-500">#{r.returnId ?? r.id}</td>
                      <td className="px-4 py-3 font-mono font-bold text-violet-700">{r.fulfillmentId ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${returnStatusCls(r.status)}`}>
                          {r.status ?? 'PENDING'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {r.pickupWindowStart ? new Date(r.pickupWindowStart).toLocaleString() : '—'}
                      </td>
                      <td className="px-4 py-3 max-w-[180px]"><JsonChips value={r.resultJson} /></td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {!INSPECTION_STATUSES.includes((r.status ?? '').toUpperCase()) && (
                          <button onClick={() => setInspectTarget(r)}
                            className="text-xs px-2.5 py-1 rounded-lg border border-blue-200 text-blue-600 hover:bg-blue-50 transition">
                            Inspect
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredReturns.length === 0 && returns.length > 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-400">No returns match your search.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* 5. Per-carrier Settlement Audit */}
      <section className="space-y-4">
        <div>
          <h2 className="text-slate-800 font-semibold">Settlement Audit by Carrier</h2>
          <p className="text-slate-400 text-xs mt-0.5">View all settlements for a specific carrier for reconciliation and dispute review</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div>
            <label className={lbl}>Select Carrier</label>
            <select
              value={auditCarrier}
              onChange={e => e.target.value ? loadAudit(e.target.value) : setAuditCarrier('')}
              className={`${inp} max-w-sm`}
            >
              <option value="">Select carrier to audit…</option>
              {carriers.map(c => (
                <option key={c.carrierId} value={c.carrierId}>{c.carrierId} — {c.name ?? ''}</option>
              ))}
            </select>
          </div>

          {!auditCarrier && (
            <p className="text-slate-400 text-xs text-center py-6">Select a carrier above to load their settlement history.</p>
          )}
          {auditLoad && (
            <div className="flex items-center gap-2 justify-center py-6">
              <div className="w-4 h-4 border-2 border-slate-300 border-t-violet-500 rounded-full animate-spin" />
              <span className="text-slate-500 text-sm">Loading settlements…</span>
            </div>
          )}
          {auditCarrier && !auditLoad && auditSettles.length === 0 && (
            <p className="text-slate-400 text-xs text-center py-6">No settlements found for {auditCarrier}.</p>
          )}
          {auditCarrier && !auditLoad && auditSettles.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Settlement ID','Period','Gross Billed','Carrier Fees','Commissions','Net Payable','Status'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditSettles.map(s => (
                    <tr key={s.settlementId ?? s.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono text-slate-500">#{s.settlementId ?? s.id}</td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                        {s.periodStart ? new Date(s.periodStart).toLocaleDateString() : '—'}
                        {' – '}
                        {s.periodEnd ? new Date(s.periodEnd).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-slate-800 font-semibold">
                        {s.grossBilled != null ? `₹${Number(s.grossBilled).toFixed(2)}` : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-red-600 font-medium">
                        {s.carrierFees != null ? `-₹${Number(s.carrierFees).toFixed(2)}` : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-amber-600 font-medium">
                        {s.commissions != null ? `₹${Number(s.commissions).toFixed(2)}` : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-emerald-700 font-bold">
                        {s.netPayable != null ? `₹${Number(s.netPayable).toFixed(2)}` : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${settlementStatusCls(s.status)}`}>
                          {s.status ?? '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t border-slate-200">
                    <td colSpan={2} className="px-4 py-2.5 text-xs text-slate-500 font-semibold">{auditSettles.length} settlement{auditSettles.length !== 1 ? 's' : ''}</td>
                    <td className="px-4 py-2.5 text-xs font-bold text-slate-700">
                      ₹{auditSettles.reduce((s, r) => s + (Number(r.grossBilled) || 0), 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-bold text-red-600">
                      -₹{auditSettles.reduce((s, r) => s + (Number(r.carrierFees) || 0), 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-bold text-amber-600">
                      ₹{auditSettles.reduce((s, r) => s + (Number(r.commissions) || 0), 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-bold text-emerald-700">
                      ₹{auditSettles.reduce((s, r) => s + (Number(r.netPayable) || 0), 0).toFixed(2)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
