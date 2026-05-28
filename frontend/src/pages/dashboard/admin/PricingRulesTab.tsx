import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import StatusPill from '../../../components/StatusPill'
import { pricingService } from '../../../api/services/pricingService'
import { KpiCard, SectionHeader, inp, lbl } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

const RULE_TYPES = ['BASE_FEE', 'DISTANCE_BAND', 'WEIGHT_SURCHARGE', 'VOLUME_SURCHARGE', 'TIME_WINDOW_PREMIUM', 'SPECIAL_HANDLING'] as const
type RuleType = typeof RULE_TYPES[number]

// ── Client-side rule calculator ───────────────────────────────────────────────
interface CalcLine { ruleName: string; ruleType: string; amount: number; note: string }

function calcFee(rule: any, distKm: number, weightKg: number, volumeM3: number, hasSpecial: boolean, hasTimeWindow: boolean): CalcLine | null {
  const parseJ = (v: any): any => {
    if (!v) return {}
    if (typeof v === 'object') return v
    try { return JSON.parse(v) } catch { return {} }
  }
  const cond = parseJ(rule.conditionsJson)
  const calc = parseJ(rule.calculationJson)
  const rt   = (cond.ruleType ?? rule.ruleType ?? '').toUpperCase()
  const name = rule.name ?? rt
  let amount = 0
  let note   = ''

  if (rt === 'BASE_FEE') {
    amount = Number(calc.baseFee ?? 0)
    note = `Base fee`
  } else if (rt === 'DISTANCE_BAND') {
    const min = Number(cond.minKm ?? 0)
    const max = Number(cond.maxKm ?? Infinity)
    if (distKm < min || distKm > max) return null
    amount = Number(calc.baseFee ?? 0) + Number(calc.perKmRate ?? 0) * distKm
    note = `${distKm} km × ₹${calc.perKmRate ?? 0}/km + base ₹${calc.baseFee ?? 0}`
  } else if (rt === 'WEIGHT_SURCHARGE') {
    if (weightKg <= 0) return null
    amount = Number(calc.perKgRate ?? 0) * weightKg
    note = `${weightKg} kg × ₹${calc.perKgRate ?? 0}/kg`
  } else if (rt === 'VOLUME_SURCHARGE') {
    if (volumeM3 <= 0) return null
    amount = Number(calc.perKgRate ?? calc.perUnitRate ?? 0) * volumeM3
    note = `${volumeM3} m³ × rate`
  } else if (rt === 'TIME_WINDOW_PREMIUM') {
    if (!hasTimeWindow) return null
    amount = Number(calc.baseFee ?? 0) + (Number(calc.premiumPct ?? 0) / 100) * Number(calc.baseFee ?? 0)
    note = `Time-window premium ${calc.premiumPct ?? 0}%`
  } else if (rt === 'SPECIAL_HANDLING') {
    if (!hasSpecial) return null
    amount = Number(calc.baseFee ?? 0) + (Number(calc.premiumPct ?? 0) / 100) * Number(calc.baseFee ?? 0)
    note = `Special handling ${calc.premiumPct ?? 0}%`
  } else {
    return null
  }

  if (amount <= 0 && rt !== 'BASE_FEE') return null
  return { ruleName: name, ruleType: rt, amount, note }
}

function RuleCalculator({ rules }: { rules: any[] }) {
  const [open,          setOpen]          = useState(false)
  const [distKm,        setDistKm]        = useState('')
  const [weightKg,      setWeightKg]      = useState('')
  const [volumeM3,      setVolumeM3]      = useState('')
  const [hasTimeWindow, setHasTimeWindow] = useState(false)
  const [hasSpecial,    setHasSpecial]    = useState(false)

  const activeRules = rules.filter(r => (r.status ?? '').toUpperCase() === 'ACTIVE')
  const lines: CalcLine[] = open && activeRules.length > 0
    ? activeRules
        .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0))
        .flatMap(r => {
          const l = calcFee(r, Number(distKm) || 0, Number(weightKg) || 0, Number(volumeM3) || 0, hasSpecial, hasTimeWindow)
          return l ? [l] : []
        })
    : []

  const total = lines.reduce((s, l) => s + l.amount, 0)

  const tiCls = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-amber-500'

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <button onClick={() => setOpen(o => !o)}
        className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50 transition">
        <div>
          <p className="text-slate-800 font-semibold text-sm flex items-center gap-2">
            <svg className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            Rule Calculator — Dry-run Estimate
          </p>
          <p className="text-slate-400 text-xs mt-0.5">Enter order parameters to simulate fees against all active rules</p>
        </div>
        <svg className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {open && (
        <div className="border-t border-slate-100 px-6 py-5 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Distance (km)</label>
              <input type="number" step="0.1" value={distKm} onChange={e => setDistKm(e.target.value)}
                placeholder="0" className={tiCls} />
            </div>
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Weight (kg)</label>
              <input type="number" step="0.01" value={weightKg} onChange={e => setWeightKg(e.target.value)}
                placeholder="0" className={tiCls} />
            </div>
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Volume (m³)</label>
              <input type="number" step="0.001" value={volumeM3} onChange={e => setVolumeM3(e.target.value)}
                placeholder="0" className={tiCls} />
            </div>
            <div className="flex flex-col gap-2 pt-5">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" checked={hasTimeWindow} onChange={e => setHasTimeWindow(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-300 text-amber-500 focus:ring-amber-400" />
                <span className="text-slate-600 text-xs">Time window</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" checked={hasSpecial} onChange={e => setHasSpecial(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-300 text-amber-500 focus:ring-amber-400" />
                <span className="text-slate-600 text-xs">Special handling</span>
              </label>
            </div>
          </div>

          {activeRules.length === 0 ? (
            <p className="text-slate-400 text-xs text-center py-4">No active rules to simulate.</p>
          ) : lines.length === 0 ? (
            <p className="text-slate-400 text-xs text-center py-4">No rules matched these parameters.</p>
          ) : (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Rule', 'Type', 'Calculation', 'Fee (₹)'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lines.map((l, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-700 font-medium">{l.ruleName}</td>
                      <td className="px-4 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${ruleTypeColor(l.ruleType)}`}>{l.ruleType}</span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-400">{l.note}</td>
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-800">₹{l.amount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-amber-50 border-t-2 border-amber-200 font-semibold">
                    <td className="px-4 py-3 text-amber-700 text-xs uppercase tracking-wide" colSpan={3}>
                      Estimated Total ({lines.length} rule{lines.length !== 1 ? 's' : ''} applied)
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-amber-800 text-sm">₹{total.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ruleTypeColor(type: string): string {
  const t = (type ?? '').toUpperCase()
  if (t.includes('BASE'))        return 'bg-blue-100 text-blue-700 border border-blue-200'
  if (t.includes('DISTANCE'))    return 'bg-teal-100 text-teal-700 border border-teal-200'
  if (t.includes('WEIGHT'))      return 'bg-amber-100 text-amber-700 border border-amber-200'
  if (t.includes('VOLUME'))      return 'bg-orange-100 text-orange-700 border border-orange-200'
  if (t.includes('TIME') || t.includes('PREMIUM')) return 'bg-purple-100 text-purple-700 border border-purple-200'
  if (t.includes('SPECIAL'))     return 'bg-rose-100 text-rose-700 border border-rose-200'
  return 'bg-slate-100 text-slate-600 border border-slate-200'
}

export default function PricingRulesTab() {
  const [rules,    setRules]    = useState<any[]>([])
  const [loading,  setLoading]  = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const [form, setForm] = useState({
    name:          '',
    ruleType:      'BASE_FEE' as RuleType,
    baseFee:       '',
    perKmRate:     '',
    minKm:         '',
    maxKm:         '',
    perKgRate:     '',
    premiumPct:    '',
    currency:      'INR',
    effectiveFrom: '',
    effectiveTo:   '',
    priority:      '1',
    status:        'ACTIVE',
  })
  const [saving, setSaving] = useState(false)
  const [formErr, setFormErr] = useState('')
  const [formOk, setFormOk] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await pricingService.getAllRules(); setRules(r.data ?? []) }
    catch { setRules([]) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const handle = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const buildConditions = (): Record<string, any> => {
    const obj: Record<string, any> = { ruleType: form.ruleType, currency: form.currency }
    if (form.minKm) obj.minKm = Number(form.minKm)
    if (form.maxKm) obj.maxKm = Number(form.maxKm)
    return obj
  }

  const buildCalculation = (): Record<string, any> => {
    const obj: Record<string, any> = {}
    if (form.baseFee)    obj.baseFee    = Number(form.baseFee)
    if (form.perKmRate)  obj.perKmRate  = Number(form.perKmRate)
    if (form.perKgRate)  obj.perKgRate  = Number(form.perKgRate)
    if (form.premiumPct) obj.premiumPct = Number(form.premiumPct)
    return obj
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setFormErr(''); setFormOk('')
    try {
      await pricingService.createRule({
        name:            form.name,
        conditionsJson:  buildConditions(),
        calculationJson: buildCalculation(),
        effectiveFrom:   form.effectiveFrom ? `${form.effectiveFrom}T00:00:00` : null,
        effectiveTo:     form.effectiveTo   ? `${form.effectiveTo}T23:59:59`   : null,
        priority:        Number(form.priority),
        status:          form.status,
      })
      setFormOk(`Rule "${form.name}" created.`)
      toast.success(`Rule "${form.name}" created`)
      setForm({ name: '', ruleType: 'BASE_FEE', baseFee: '', perKmRate: '', minKm: '', maxKm: '', perKgRate: '', premiumPct: '', currency: 'INR', effectiveFrom: '', effectiveTo: '', priority: '1', status: 'ACTIVE' })
      setShowForm(false); load()
    } catch (ex: unknown) { setFormErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex)) }
    finally { setSaving(false) }
  }

  const activeRules = rules.filter(r => (r.status ?? '').toUpperCase() === 'ACTIVE').length

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <KpiCard label="Total Rules"   value={rules.length}  sub="Configured billing rules"  color="text-slate-900"   icon="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
        <KpiCard label="Active Rules"  value={activeRules}   sub="Currently applied"         color="text-emerald-600" icon="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        <KpiCard label="Rule Types"    value={RULE_TYPES.length} sub="Available categories"   color="text-indigo-600"  icon="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28z" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">Pricing Rule Registry</h2>
            <p className="text-slate-400 text-xs mt-0.5">Deterministic rules for base fees, distance bands, surcharges and premiums</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs hover:bg-slate-50 transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>
            <button onClick={() => { setShowForm(v => !v); setFormErr(''); setFormOk('') }}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              {showForm ? 'Cancel' : 'New Rule'}
            </button>
          </div>
        </div>

        {msg && <div className="mx-6 mt-3 px-4 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">✓ {msg}</div>}
        <div className="mx-6 mt-3"><ErrorBanner message={err} onDismiss={() => setErr('')} /></div>

        {showForm && (
          <div className="px-6 py-5 border-b border-slate-100 bg-amber-50/30">
            <p className="text-slate-700 text-sm font-semibold mb-4">Create Pricing Rule</p>
            <ErrorBanner message={formErr} onDismiss={() => setFormErr('')} />
            {formOk  && <div className="mb-3 px-4 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">✓ {formOk}</div>}
            <form onSubmit={submit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={lbl}>Rule Name <span className="text-red-400">*</span></label>
                  <input name="name" value={form.name} onChange={handle} required
                    placeholder="Standard Base Fee" className={inp} />
                </div>
                <div>
                  <label className={lbl}>Rule Type</label>
                  <select name="ruleType" value={form.ruleType} onChange={handle} className={inp}>
                    {RULE_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className={lbl}>Currency</label>
                  <input name="currency" value={form.currency} onChange={handle} placeholder="INR" className={inp} />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide">
                  Calculation Parameters — {form.ruleType.replace(/_/g,' ')}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className={lbl}>Base Fee (₹)</label>
                    <input name="baseFee" type="number" step="0.01" value={form.baseFee} onChange={handle} placeholder="50.00" className={inp} />
                  </div>
                  {(form.ruleType === 'DISTANCE_BAND') && <>
                    <div>
                      <label className={lbl}>Per-km Rate (₹)</label>
                      <input name="perKmRate" type="number" step="0.01" value={form.perKmRate} onChange={handle} placeholder="5.00" className={inp} />
                    </div>
                    <div>
                      <label className={lbl}>Min km</label>
                      <input name="minKm" type="number" value={form.minKm} onChange={handle} placeholder="0" className={inp} />
                    </div>
                    <div>
                      <label className={lbl}>Max km</label>
                      <input name="maxKm" type="number" value={form.maxKm} onChange={handle} placeholder="50" className={inp} />
                    </div>
                  </>}
                  {(form.ruleType === 'WEIGHT_SURCHARGE') && (
                    <div>
                      <label className={lbl}>Per-kg Rate (₹)</label>
                      <input name="perKgRate" type="number" step="0.01" value={form.perKgRate} onChange={handle} placeholder="10.00" className={inp} />
                    </div>
                  )}
                  {(form.ruleType === 'TIME_WINDOW_PREMIUM' || form.ruleType === 'SPECIAL_HANDLING') && (
                    <div>
                      <label className={lbl}>Premium (%)</label>
                      <input name="premiumPct" type="number" step="0.1" value={form.premiumPct} onChange={handle} placeholder="20" className={inp} />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className={lbl}>Effective From</label>
                  <input name="effectiveFrom" type="date" value={form.effectiveFrom} onChange={handle} className={inp} />
                </div>
                <div>
                  <label className={lbl}>Effective To</label>
                  <input name="effectiveTo" type="date" value={form.effectiveTo} onChange={handle} className={inp} />
                </div>
                <div>
                  <label className={lbl}>Priority</label>
                  <input name="priority" type="number" min="1" value={form.priority} onChange={handle} className={inp} />
                </div>
                <div>
                  <label className={lbl}>Status</label>
                  <select name="status" value={form.status} onChange={handle} className={inp}>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">Cancel</button>
                <button type="submit" disabled={saving}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold disabled:opacity-60 transition">
                  {saving ? 'Creating…' : 'Create Rule'}
                </button>
              </div>
            </form>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-10"><div className="w-5 h-5 border-2 border-slate-300 border-t-amber-500 rounded-full animate-spin" /></div>
        ) : rules.length === 0 ? (
          <div className="flex flex-col items-center py-12 gap-3 text-center px-6">
            <svg className="w-12 h-12 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
            </svg>
            <p className="text-slate-500 text-sm font-medium">No pricing rules configured yet</p>
            <button onClick={() => setShowForm(true)} className="text-amber-600 text-xs underline underline-offset-2">Create the first rule</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Rule ID', 'Name', 'Type', 'Calculation', 'Priority', 'Effective Period', 'Status'].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rules.map((r: any) => {
                  const id = r.ruleId ?? r.id
                  // conditionsJson / calculationJson may be a string (DB-stored) or
                  // a parsed object (when the backend returns nested JSON directly)
                  const parseJsonField = (v: any): any => {
                    if (v == null) return {}
                    if (typeof v === 'object') return v
                    try { return JSON.parse(v) } catch { return {} }
                  }
                  let calcPreview = '—'
                  try {
                    const calc = parseJsonField(r.calculationJson)
                    const parts: string[] = []
                    if (calc.baseFee != null) parts.push(`Base ₹${calc.baseFee}`)
                    if (calc.perKmRate != null) parts.push(`+₹${calc.perKmRate}/km`)
                    if (calc.perKgRate != null) parts.push(`+₹${calc.perKgRate}/kg`)
                    if (calc.premiumPct != null) parts.push(`+${calc.premiumPct}%`)
                    calcPreview = parts.join(', ') || JSON.stringify(calc).slice(0, 40)
                  } catch { calcPreview = '—' }
                  let ruleType = '—'
                  try {
                    const cond = parseJsonField(r.conditionsJson)
                    ruleType = cond.ruleType ?? '—'
                  } catch {}
                  const isActive = (r.status ?? '').toUpperCase() === 'ACTIVE'
                  return (
                    <tr key={id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-400">{id ?? '—'}</td>
                      <td className="px-5 py-3.5 text-slate-800 font-semibold">{r.name ?? '—'}</td>
                      <td className="px-5 py-3.5">
                        <span className={`px-2 py-0.5 rounded-lg text-xs font-mono font-semibold ${ruleTypeColor(ruleType)}`}>
                          {ruleType}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs max-w-[200px] truncate" title={calcPreview}>{calcPreview}</td>
                      <td className="px-5 py-3.5 text-slate-600 text-center font-semibold">{r.priority ?? '—'}</td>
                      <td className="px-5 py-3.5 text-slate-400 text-xs whitespace-nowrap">
                        {r.effectiveFrom ? new Date(r.effectiveFrom).toLocaleDateString() : '∞'}
                        {' → '}
                        {r.effectiveTo ? new Date(r.effectiveTo).toLocaleDateString() : '∞'}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusPill status={isActive ? 'success' : 'inactive'} label={r.status ?? '—'} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RuleCalculator rules={rules} />
    </div>
  )
}
