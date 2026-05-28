import { useState } from 'react'
import toast from 'react-hot-toast'
import StatusPill from '../../../components/StatusPill'
import { pricingService } from '../../../api/services/pricingService'
import { fmt, settlementVariant, rowBorder } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

const SETTLEMENT_STATUSES = ['GENERATED', 'PENDING', 'VALIDATED', 'APPROVED', 'PAID', 'DISCREPANCY', 'DISPUTED'] as const
type SettlementStatus = typeof SETTLEMENT_STATUSES[number]

const NEXT_STATUS: Record<SettlementStatus, SettlementStatus | null> = {
  GENERATED:   'PENDING',
  PENDING:     'VALIDATED',
  VALIDATED:   'APPROVED',
  APPROVED:    'PAID',
  PAID:        null,
  DISCREPANCY: 'DISPUTED',
  DISPUTED:    'VALIDATED',
}

const STATUS_LABEL: Record<SettlementStatus, string> = {
  GENERATED:   'Submit for Review →',
  PENDING:     'Mark Validated →',
  VALIDATED:   'Approve →',
  APPROVED:    'Mark Paid →',
  PAID:        '',
  DISCREPANCY: 'Escalate →',
  DISPUTED:    'Re-Validate →',
}

// ── StatusAdvanceButton ───────────────────────────────────────────────────────
function StatusAdvanceButton({ settlement, onUpdated }: { settlement: any; onUpdated: () => void }) {
  const [loading, setLoading] = useState(false)
  const st = (settlement.status?.toUpperCase() ?? '') as SettlementStatus
  const next = NEXT_STATUS[st]
  if (!next) return <span className="text-xs text-emerald-600 font-semibold">✓ Complete</span>

  const handleAdvance = async () => {
    setLoading(true)
    try {
      await pricingService.updateSettlementStatus(settlement.settleId, next)
      toast.success(`Settlement #${settlement.settleId} → ${next}`)
      onUpdated()
    } catch (e: unknown) {
      toast.error(getErrorMessage(e))
    } finally { setLoading(false) }
  }

  return (
    <button onClick={handleAdvance} disabled={loading}
      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-medium transition disabled:opacity-60 whitespace-nowrap">
      {loading
        ? <span className="w-3 h-3 border border-white/40 border-t-white rounded-full animate-spin" />
        : STATUS_LABEL[st]
      }
    </button>
  )
}

// ── DiscrepancyReviewer ───────────────────────────────────────────────────────
function DiscrepancyReviewer({ settlement, carrier }: { settlement: any; carrier: any }) {
  const [open, setOpen] = useState(false)
  const st = settlement.status?.toUpperCase()
  if (!['DISCREPANCY', 'DISPUTED'].includes(st)) return null

  let discJson: any = {}
  try { discJson = JSON.parse(settlement.discrepanciesJson || '{}') } catch {}

  return (
    <div className="mt-1.5">
      <button onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 font-medium transition">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
        {open ? 'Hide' : 'Review Discrepancy'}
      </button>
      {open && (
        <div className="mt-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs space-y-1.5">
          <p className="font-semibold text-red-700">Discrepancy — Settlement #{settlement.settleId}</p>
          <p className="text-red-600">Carrier: <strong>{carrier?.name ?? settlement.carrierId}</strong></p>
          <div className="grid grid-cols-3 gap-2 text-red-700 font-mono">
            <div><p className="text-red-400 font-sans font-medium mb-0.5">Gross Billed</p><p>₹{Number(settlement.grossBilled).toFixed(2)}</p></div>
            <div><p className="text-red-400 font-sans font-medium mb-0.5">Carrier Fees</p><p>-₹{Number(settlement.carrierFees).toFixed(2)}</p></div>
            <div><p className="text-red-400 font-sans font-medium mb-0.5">Commissions</p><p>-₹{Number(settlement.commissions).toFixed(2)}</p></div>
          </div>
          <div className="border-t border-red-200 pt-1.5">
            <span className="text-red-500">Expected Net: </span>
            <span className="font-bold text-red-800 font-mono">₹{(Number(settlement.grossBilled) - Number(settlement.carrierFees) - Number(settlement.commissions)).toFixed(2)}</span>
            <span className="ml-3 text-red-500">Recorded Net: </span>
            <span className="font-bold text-red-800 font-mono">₹{Number(settlement.netPayable).toFixed(2)}</span>
          </div>
          {discJson.warning && (
            <p className="text-amber-700 bg-amber-50 rounded px-2 py-1 border border-amber-200">{discJson.warning}</p>
          )}
          <p className="text-red-400">Update to DISPUTED to escalate, or VALIDATED once resolved.</p>
        </div>
      )}
    </div>
  )
}

// ── GenerateSettlementPanel ───────────────────────────────────────────────────
function GenerateSettlementPanel({ carriers, onGenerated }: { carriers: any[]; onGenerated: () => void }) {
  const [carrierId,   setCarrierId]   = useState('')
  const [periodStart, setPeriodStart] = useState(() => {
    const n = new Date(), p = (x: number) => String(x).padStart(2, '0')
    return `${n.getFullYear()}-${p(n.getMonth() + 1)}-01`
  })
  const [periodEnd,   setPeriodEnd]   = useState(() => {
    const n = new Date(), p = (x: number) => String(x).padStart(2, '0')
    return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`
  })
  const [generating, setGenerating]  = useState(false)
  const [result,     setResult]      = useState<any>(null)
  const [err,        setErr]         = useState('')

  const handleGenerate = async () => {
    if (!carrierId) { setErr('Select a carrier.'); return }
    setErr(''); setResult(null); setGenerating(true)
    try {
      const res = await pricingService.generateSettlement({
        carrierId,
        periodStart: `${periodStart}T00:00:00`,
        periodEnd:   `${periodEnd}T23:59:59`,
      })
      setResult(res.data)
      toast.success(`Settlement #${res.data.settleId} generated`)
      onGenerated()
    } catch (e: unknown) {
      setErr(getErrorMessage(e)); toast.error(getErrorMessage(e))
    } finally { setGenerating(false) }
  }

  const inp = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-teal-500'

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <div className="flex items-center gap-2 mb-1">
        <div className="w-2 h-2 rounded-full bg-teal-400" />
        <h2 className="text-slate-800 font-semibold text-sm">Auto-Generate Settlement</h2>
        <span className="ml-auto text-xs text-slate-400">Aggregates carrier bookings for the period</span>
      </div>
      <p className="text-slate-400 text-xs mb-4">
        Select a carrier and period to automatically aggregate bookings and compute GrossBilled, CarrierFees (10%), Commissions (5%), and NetPayable.
      </p>
      <ErrorBanner message={err} onDismiss={() => setErr('')} />
      {result && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm space-y-1">
          <p className="font-semibold">Settlement #{result.settleId} generated — Status: {result.status}</p>
          <p className="text-xs">
            Gross: <strong>₹{Number(result.grossBilled).toFixed(2)}</strong> · Fees: ₹{Number(result.carrierFees).toFixed(2)} · Commissions: ₹{Number(result.commissions).toFixed(2)} · <strong>Net: ₹{Number(result.netPayable).toFixed(2)}</strong>
          </p>
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-end">
        <div className="sm:col-span-2">
          <label className="text-slate-500 text-xs font-medium block mb-1.5">Carrier</label>
          <select value={carrierId} onChange={e => setCarrierId(e.target.value)} className={inp}>
            <option value="">— Select carrier —</option>
            {carriers.map(c => <option key={c.carrierId} value={c.carrierId}>{c.name} ({c.carrierId?.slice(0, 8)}…)</option>)}
          </select>
        </div>
        <div>
          <label className="text-slate-500 text-xs font-medium block mb-1.5">Period Start</label>
          <input type="date" value={periodStart} onChange={e => setPeriodStart(e.target.value)} className={inp} />
        </div>
        <div>
          <label className="text-slate-500 text-xs font-medium block mb-1.5">Period End</label>
          <input type="date" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} className={inp} />
        </div>
        <div className="sm:col-span-4 flex justify-end">
          <button onClick={handleGenerate} disabled={generating || !carrierId}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition disabled:opacity-60">
            {generating ? (
              <><div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> Generating…</>
            ) : (
              <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" /></svg> Generate Settlement</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── ManualSettlementModal ─────────────────────────────────────────────────────
function ManualSettlementModal({ carriers, onClose, onSaved }: { carriers: any[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    carrierId: '', periodStart: '', periodEnd: '',
    grossBilled: '', carrierFees: '', commissions: '', netPayable: '',
    status: 'PENDING',
  })
  const [saving, setSaving] = useState(false)
  const [err,    setErr]    = useState('')
  const f = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))
  const inp = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-teal-500'

  const handleSave = async () => {
    if (!form.carrierId || !form.periodStart || !form.periodEnd) { setErr('Carrier and period are required.'); return }
    setErr(''); setSaving(true)
    try {
      await pricingService.createSettlement({
        carrierId:   form.carrierId,
        periodStart: `${form.periodStart}T00:00:00`,
        periodEnd:   `${form.periodEnd}T23:59:59`,
        grossBilled: Number(form.grossBilled) || 0,
        carrierFees: Number(form.carrierFees) || 0,
        commissions: Number(form.commissions) || 0,
        netPayable:  Number(form.netPayable)  || 0,
        status:      form.status,
        generatedAt: new Date().toISOString(),
      })
      onSaved(); onClose()
    } catch (e: unknown) {
      setErr(getErrorMessage(e))
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-slate-800 font-semibold text-sm">Manual Settlement Entry</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="p-6 space-y-4">
          {err && <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{err}</div>}
          <div>
            <label className="text-slate-500 text-xs font-medium block mb-1.5">Carrier *</label>
            <select value={form.carrierId} onChange={e => f('carrierId', e.target.value)} className={inp}>
              <option value="">— Select carrier —</option>
              {carriers.map(c => <option key={c.carrierId} value={c.carrierId}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Period Start *</label>
              <input type="date" value={form.periodStart} onChange={e => f('periodStart', e.target.value)} className={inp} />
            </div>
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Period End *</label>
              <input type="date" value={form.periodEnd} onChange={e => f('periodEnd', e.target.value)} className={inp} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Gross Billed</label>
              <input type="number" step="0.01" placeholder="0.00" value={form.grossBilled} onChange={e => f('grossBilled', e.target.value)} className={inp} />
            </div>
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Carrier Fees</label>
              <input type="number" step="0.01" placeholder="0.00" value={form.carrierFees} onChange={e => f('carrierFees', e.target.value)} className={inp} />
            </div>
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Commissions</label>
              <input type="number" step="0.01" placeholder="0.00" value={form.commissions} onChange={e => f('commissions', e.target.value)} className={inp} />
            </div>
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Net Payable</label>
              <input type="number" step="0.01" placeholder="0.00" value={form.netPayable} onChange={e => f('netPayable', e.target.value)} className={inp} />
            </div>
          </div>
          <div>
            <label className="text-slate-500 text-xs font-medium block mb-1.5">Status</label>
            <select value={form.status} onChange={e => f('status', e.target.value)} className={inp}>
              {['PENDING', 'VALIDATED', 'PAID', 'DISCREPANCY', 'DISPUTED'].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition disabled:opacity-60">
            {saving ? 'Saving…' : 'Save Settlement'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── SettlementsTab ────────────────────────────────────────────────────────────
export default function SettlementsTab({
  rows, carriers, reconciled, onToggleReconciled, onRefresh,
}: {
  rows: any[]; carriers: any[]; reconciled: Record<string, boolean>;
  onToggleReconciled: (id: string) => void; onRefresh: () => void;
}) {
  const [showManualModal, setShowManualModal] = useState(false)
  const [statusFilter, setStatusFilter]       = useState('ALL')

  const filtered      = statusFilter === 'ALL' ? rows : rows.filter(({ settlement: s }) => s.status?.toUpperCase() === statusFilter)
  const reconciledCnt = Object.values(reconciled).filter(Boolean).length
  const reconciledPct = rows.length > 0 ? Math.round((reconciledCnt / rows.length) * 100) : 0
  const disputedCount = rows.filter(({ settlement: s }) => ['DISCREPANCY', 'DISPUTED'].includes(s.status?.toUpperCase())).length
  const totals = filtered.reduce((acc, { settlement: s }) => ({
    gross: acc.gross + Number(s.grossBilled ?? 0),
    fees:  acc.fees  + Number(s.carrierFees ?? 0),
    comms: acc.comms + Number(s.commissions ?? 0),
    net:   acc.net   + Number(s.netPayable  ?? 0),
  }), { gross: 0, fees: 0, comms: 0, net: 0 })

  const handleCSV = () => {
    const headers = ['Settlement ID', 'Carrier ID', 'Carrier Name', 'Period Start', 'Period End', 'Gross Billed', 'Carrier Fees', 'Commissions', 'Net Payable', 'Status', 'Reconciled']
    const csvRows = rows.map(({ carrier: c, settlement: s }) => [
      s.settleId, c.carrierId, c.name,
      s.periodStart ? new Date(s.periodStart).toLocaleDateString() : '',
      s.periodEnd   ? new Date(s.periodEnd).toLocaleDateString()   : '',
      s.grossBilled, s.carrierFees, s.commissions, s.netPayable,
      s.status, reconciled[s.settleId] ? 'YES' : 'NO',
    ])
    const csv  = [headers, ...csvRows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = `smartlogix_settlements_${new Date().toISOString().slice(0, 10)}.csv`
    a.click(); URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {disputedCount > 0 && (
        <div className="flex items-start gap-3 px-5 py-4 rounded-xl bg-red-50 border border-red-200">
          <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
          <div>
            <p className="text-red-700 font-semibold text-sm">Settlement Discrepancies Detected</p>
            <p className="text-red-600 text-xs mt-0.5">
              {disputedCount} settlement{disputedCount > 1 ? 's are' : ' is'} flagged as DISCREPANCY or DISPUTED. Review and reconcile before the next ERP export.
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-0">
            <h2 className="text-slate-800 font-semibold text-sm">Carrier Settlements</h2>
            <p className="text-slate-400 text-xs mt-0.5">{rows.length} records · {carriers.length} carriers</p>
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 focus:outline-none focus:ring-1 focus:ring-teal-500">
            {['ALL', ...SETTLEMENT_STATUSES].map(s => <option key={s}>{s}</option>)}
          </select>
          <button onClick={() => setShowManualModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition">
            + Manual Entry
          </button>
          <button onClick={handleCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>
            Export CSV
          </button>
        </div>

        {/* Reconciliation progress bar */}
        {rows.length > 0 && (
          <div className="px-6 py-3 border-b border-slate-100 flex items-center gap-4">
            <span className="text-xs text-slate-500 shrink-0">Reconciliation</span>
            <div className="flex-1 bg-slate-100 rounded-full h-2">
              <div className={`h-2 rounded-full transition-all ${reconciledPct === 100 ? 'bg-emerald-500' : 'bg-teal-500'}`} style={{ width: `${reconciledPct}%` }} />
            </div>
            <span className="text-xs font-semibold text-slate-600 shrink-0 w-20 text-right">{reconciledCnt}/{rows.length} ({reconciledPct}%)</span>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2 text-center px-6">
            <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75" />
            </svg>
            <p className="text-slate-500 text-sm font-medium">No settlements found</p>
            <p className="text-slate-400 text-xs">Use the Auto-Generate panel below or add a manual entry.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  {['Settle ID', 'Carrier', 'Period', 'Gross Billed', 'Carrier Fees', 'Commissions', 'Net Payable', 'Status', 'Action', 'Reconciled'].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(({ carrier: c, settlement: s }) => {
                  const st    = s.status?.toUpperCase()
                  const rowBg = st === 'PAID' ? 'bg-emerald-50/30' : st === 'VALIDATED' ? 'bg-emerald-50/20' : (st === 'DISCREPANCY' || st === 'DISPUTED') ? 'bg-red-50/40' : ''
                  return (
                    <tr key={s.settleId} className={`hover:bg-slate-50 transition-colors ${rowBorder(s.status)} ${rowBg}`}>
                      <td className="px-5 py-3.5 font-mono text-xs text-teal-700 font-semibold">{s.settleId}</td>
                      <td className="px-5 py-3.5 text-slate-800 font-medium whitespace-nowrap">{c.name}</td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs whitespace-nowrap">
                        {s.periodStart ? new Date(s.periodStart).toLocaleDateString() : '—'} → {s.periodEnd ? new Date(s.periodEnd).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 font-medium">{fmt(s.grossBilled)}</td>
                      <td className="px-5 py-3.5 text-red-600 font-medium">{fmt(s.carrierFees)}</td>
                      <td className="px-5 py-3.5 text-red-600 font-medium">{fmt(s.commissions)}</td>
                      <td className="px-5 py-3.5 text-slate-900 font-semibold">{fmt(s.netPayable)}</td>
                      <td className="px-5 py-3.5">
                        <StatusPill status={settlementVariant(s.status)} label={s.status ?? '—'} />
                        <DiscrepancyReviewer settlement={s} carrier={c} />
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusAdvanceButton settlement={s} onUpdated={onRefresh} />
                      </td>
                      <td className="px-5 py-3.5">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={!!reconciled[s.settleId]} onChange={() => onToggleReconciled(s.settleId)}
                            className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500" />
                          <span className={`text-xs font-medium ${reconciled[s.settleId] ? 'text-emerald-600' : 'text-slate-400'}`}>
                            {reconciled[s.settleId] ? 'Reconciled' : 'Pending'}
                          </span>
                        </label>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t-2 border-slate-200 font-semibold">
                  <td className="px-5 py-3 text-xs text-slate-600 uppercase tracking-wide" colSpan={3}>Totals ({filtered.length})</td>
                  <td className="px-5 py-3 text-slate-800">{fmt(totals.gross)}</td>
                  <td className="px-5 py-3 text-red-600">{fmt(totals.fees)}</td>
                  <td className="px-5 py-3 text-red-600">{fmt(totals.comms)}</td>
                  <td className="px-5 py-3 text-slate-900">{fmt(totals.net)}</td>
                  <td colSpan={3} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      <GenerateSettlementPanel carriers={carriers} onGenerated={onRefresh} />
      {showManualModal && <ManualSettlementModal carriers={carriers} onClose={() => setShowManualModal(false)} onSaved={onRefresh} />}
    </div>
  )
}
