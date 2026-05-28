import { useState, useRef } from 'react'
import { managerService } from '../../../api/services/managerService'
import type { ZoneCheckResult } from '../../../api/services/managerService'
import { inp, lbl, ZoneBadge } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── Bulk Import ───────────────────────────────────────────────────────────────
type BulkRow = {
  rowNum: number
  orderId: string; merchantId: string; serviceLevel: string; packageWeightKg: string
  deliveryPostalCode: string; deliveryAddress: string; deliveryLat: string; deliveryLon: string
  deliveryWindowStart: string; deliveryWindowEnd: string
  parseErr?: string
  zoneResult?: ZoneCheckResult | null
  zoneChecking?: boolean
  submitResult?: any
  submitErr?: string
}

const BULK_HEADERS = [
  'orderId','merchantId','serviceLevel','packageWeightKg',
  'deliveryPostalCode','deliveryAddress','deliveryLat','deliveryLon',
  'deliveryWindowStart','deliveryWindowEnd',
]

function BulkImportPanel({ activeMerchants }: { activeMerchants: any[] }) {
  const [csv,             setCsv]             = useState('')
  const [rows,            setRows]            = useState<BulkRow[]>([])
  const [validating,      setValidating]      = useState(false)
  const [submitting,      setSubmitting]      = useState(false)
  const [filter,          setFilter]          = useState<'ALL' | 'IN_ZONE' | 'ERROR'>('ALL')
  const [forceReviewBulk, setForceReviewBulk] = useState(false)

  const parseCSV = (): BulkRow[] => {
    const lines = csv.trim().split('\n').filter(l => l.trim())
    if (!lines.length) return []
    const firstLine = lines[0].toLowerCase()
    const hasHeader = BULK_HEADERS.some(h => firstLine.includes(h.toLowerCase()))
    const dataLines = hasHeader ? lines.slice(1) : lines
    return dataLines.map((line, i): BulkRow => {
      const cols = line.split(',').map(c => c.trim().replace(/^["']|["']$/g, ''))
      if (cols.length < 4) {
        return {
          rowNum: i + 1, orderId: cols[0] ?? '', merchantId: '', serviceLevel: '',
          packageWeightKg: '', deliveryPostalCode: '', deliveryAddress: '',
          deliveryLat: '', deliveryLon: '', deliveryWindowStart: '', deliveryWindowEnd: '',
          parseErr: 'Too few columns — need at least: orderId, merchantId, serviceLevel, packageWeightKg',
        }
      }
      return {
        rowNum: i + 1,
        orderId:            cols[0] ?? '',
        merchantId:         cols[1] ?? '',
        serviceLevel:       cols[2] ?? 'STANDARD',
        packageWeightKg:    cols[3] ?? '',
        deliveryPostalCode: cols[4] ?? '',
        deliveryAddress:    cols[5] ?? '',
        deliveryLat:        cols[6] ?? '',
        deliveryLon:        cols[7] ?? '',
        deliveryWindowStart:cols[8] ?? '',
        deliveryWindowEnd:  cols[9] ?? '',
      }
    })
  }

  const runDryRun = async () => {
    const parsed = parseCSV()
    if (!parsed.length) return
    setRows(parsed.map(r => ({ ...r, zoneChecking: !r.parseErr })))
    setValidating(true)
    const updated = [...parsed]
    await Promise.allSettled(
      parsed.map(async (row, idx) => {
        if (row.parseErr) return
        const postal = row.deliveryPostalCode.trim()
        const lat    = row.deliveryLat ? Number(row.deliveryLat) : undefined
        const lon    = row.deliveryLon ? Number(row.deliveryLon) : undefined
        if (!postal && !(lat && lon)) {
          updated[idx] = { ...row, zoneResult: null, zoneChecking: false }; return
        }
        try {
          const r = await managerService.zoneCheck({ postalCode: postal || undefined, lat, lon })
          updated[idx] = { ...row, zoneResult: r.data, zoneChecking: false }
        } catch {
          updated[idx] = { ...row, zoneResult: null, zoneChecking: false }
        }
      })
    )
    setRows([...updated])
    setValidating(false)
  }

  const submitValid = async () => {
    setSubmitting(true)
    const toSubmit = rows.filter(r => !r.parseErr && (r.zoneResult?.outcomeCode === 'IN_ZONE' || forceReviewBulk))
    const updated = [...rows]
    await Promise.allSettled(
      toSubmit.map(async row => {
        const idx = rows.indexOf(row)
        try {
          const res = await managerService.ingestFulfillment({
            orderId:            row.orderId,
            merchantId:         Number(row.merchantId),
            serviceLevel:       row.serviceLevel || 'STANDARD',
            packageWeightKg:    Number(row.packageWeightKg),
            deliveryPostalCode: row.deliveryPostalCode || null,
            deliveryAddress:    row.deliveryAddress    || null,
            deliveryLat:        row.deliveryLat  ? Number(row.deliveryLat)  : null,
            deliveryLon:        row.deliveryLon  ? Number(row.deliveryLon)  : null,
            deliveryWindowStart:row.deliveryWindowStart || null,
            deliveryWindowEnd:  row.deliveryWindowEnd   || null,
            channel:            'CSV',
            forceReview:        forceReviewBulk,
          })
          updated[idx] = { ...row, submitResult: res.data, submitErr: undefined }
        } catch (ex: unknown) {
          updated[idx] = { ...row, submitErr: getErrorMessage(ex) }
        }
      })
    )
    setRows([...updated])
    setSubmitting(false)
  }

  const totalRows     = rows.length
  const inZoneRows    = rows.filter(r => r.zoneResult?.outcomeCode === 'IN_ZONE').length
  const errorRows     = rows.filter(r => r.parseErr || (r.zoneResult != null && r.zoneResult.outcomeCode !== 'IN_ZONE')).length
  const submittedRows = rows.filter(r => r.submitResult).length
  const submitCount   = forceReviewBulk ? rows.filter(r => !r.parseErr).length : inZoneRows

  const displayRows = filter === 'IN_ZONE' ? rows.filter(r => r.zoneResult?.outcomeCode === 'IN_ZONE')
    : filter === 'ERROR' ? rows.filter(r => r.parseErr || (r.zoneResult != null && r.zoneResult.outcomeCode !== 'IN_ZONE'))
    : rows

  const rowStatusColor = (r: BulkRow) => {
    if (r.submitResult)                                     return 'text-emerald-700 bg-emerald-50'
    if (r.submitErr || r.parseErr)                         return 'text-red-700 bg-red-50'
    if (!r.zoneResult)                                     return 'text-slate-500 bg-slate-50'
    if (r.zoneResult.outcomeCode === 'IN_ZONE')            return 'text-emerald-700 bg-emerald-50'
    if (r.zoneResult.outcomeCode === 'CAPACITY_EXCEEDED')  return 'text-amber-700 bg-amber-50'
    return 'text-red-700 bg-red-50'
  }

  const rowStatusLabel = (r: BulkRow) => {
    if (r.submitResult) return `✓ ${r.submitResult.fulfillmentId}`
    if (r.submitErr)    return `✗ ${r.submitErr}`
    if (r.parseErr)     return 'Parse error'
    if (r.zoneChecking) return 'Checking…'
    if (!r.zoneResult)  return 'No address data'
    return r.zoneResult.outcomeCode
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="text-slate-800 font-semibold text-sm">Bulk CSV Import</h2>
        <p className="text-slate-400 text-xs mt-0.5">
          Paste CSV rows below (headers optional). Column order:{' '}
          <span className="font-mono text-slate-500">orderId, merchantId, serviceLevel, packageWeightKg, postalCode, address, lat, lon, windowStart, windowEnd</span>
        </p>
      </div>
      <div className="p-6 space-y-4">
        <textarea value={csv} onChange={e => setCsv(e.target.value)} rows={5}
          placeholder={`ORD-001,1,STANDARD,2.5,600001,Anna Salai Chennai,13.0478,80.2536,,\nORD-002,1,EXPRESS,1.2,600034,T.Nagar Chennai,13.0499,80.2341,,`}
          className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-400 resize-y" />

        <div className="flex items-center gap-3 flex-wrap">
          <button type="button" onClick={runDryRun} disabled={validating || !csv.trim()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium disabled:opacity-60 transition">
            {validating
              ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Validating…</>
              : <>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Validate (Dry Run)
                </>
            }
          </button>
          {rows.length > 0 && !validating && (
            <>
              <label className="flex items-center gap-1.5 cursor-pointer select-none">
                <input type="checkbox" checked={forceReviewBulk} onChange={e => setForceReviewBulk(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-300" />
                <span className="text-slate-600 text-xs">Include out-of-zone rows as PENDING_REVIEW</span>
              </label>
              <button type="button" onClick={submitValid} disabled={submitting || submitCount === 0}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium disabled:opacity-60 transition">
                {submitting
                  ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Submitting…</>
                  : <>
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                      </svg>
                      Submit {submitCount} Order{submitCount !== 1 ? 's' : ''}
                    </>
                }
              </button>
            </>
          )}
        </div>

        {rows.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Records',   value: totalRows,     color: 'text-slate-700'   },
              { label: 'Valid In-Zone',   value: inZoneRows,    color: 'text-emerald-600' },
              { label: 'Critical Errors', value: errorRows,     color: 'text-red-600'     },
              { label: 'Submitted',       value: submittedRows, color: 'text-indigo-600'  },
            ].map(s => (
              <div key={s.label} className="bg-slate-50 rounded-lg p-3 border border-slate-100 text-center">
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-slate-400 text-xs mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        {rows.length > 0 && (
          <div className="flex items-center gap-2">
            {(['ALL', 'IN_ZONE', 'ERROR'] as const).map(f => (
              <button key={f} type="button" onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                  filter === f
                    ? f === 'IN_ZONE' ? 'bg-emerald-100 text-emerald-700'
                      : f === 'ERROR' ? 'bg-red-100 text-red-700'
                      : 'bg-slate-200 text-slate-700'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}>
                {f === 'ALL' ? `All (${totalRows})` : f === 'IN_ZONE' ? `In-Zone (${inZoneRows})` : `Errors (${errorRows})`}
              </button>
            ))}
          </div>
        )}

        {displayRows.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['#','Order ID','Merchant','Svc Level','Weight','Postal','Zone Status'].map(h => (
                    <th key={h} className="px-3 py-2 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayRows.map(r => (
                  <tr key={r.rowNum} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 text-slate-400">{r.rowNum}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-700">{r.orderId || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {activeMerchants.find(m => String(m.id ?? m.merchantId) === String(r.merchantId))?.name ?? (r.merchantId || '—')}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{r.serviceLevel || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-600">{r.packageWeightKg ? `${r.packageWeightKg} kg` : '—'}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">{r.deliveryPostalCode || '—'}</td>
                    <td className="px-3 py-2.5">
                      <span title={r.parseErr ?? r.zoneResult?.message ?? ''}
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${rowStatusColor(r)}`}>
                        {rowStatusLabel(r)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Single Order Form ─────────────────────────────────────────────────────────
function SingleOrderForm({ activeMerchants }: { activeMerchants: any[] }) {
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
  const [forceReview,  setForceReview]  = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const zoneBlocked =
    zoneResult != null &&
    (zoneResult.outcomeCode === 'OUT_OF_ZONE' ||
     zoneResult.outcomeCode === 'INACTIVE_ZONE' ||
     zoneResult.outcomeCode === 'CAPACITY_EXCEEDED') &&
    !forceReview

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
        managerService.zoneCheck({
          postalCode: postalCode || undefined, lat, lon,
          deliveryWindowStart: updated.deliveryWindowStart || undefined,
        })
          .then(r => { setZoneResult(r.data); setZoneChecking(false) })
          .catch(() => { setZoneResult(null); setZoneChecking(false) })
      }, 600)
    }
  }

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSaving(true); setErr(''); setResult(null)
    if ((form.deliveryLat && !form.deliveryLon) || (!form.deliveryLat && form.deliveryLon)) {
      setErr('Both Latitude and Longitude must be provided together.'); setSaving(false); return
    }
    try {
      const res = await managerService.ingestFulfillment({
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
        forceReview,
      })
      setResult(res.data)
      setForm({
        orderId: '', merchantId: '', serviceLevel: 'STANDARD',
        productName: '',
        packageWeightKg: '', packageVolumeM3: '',
        deliveryWindowStart: '', deliveryWindowEnd: '',
        deliveryAddress: '', deliveryPostalCode: '', deliveryLat: '', deliveryLon: '',
      })
      setZoneResult(null); setForceReview(false)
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
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-slate-800 font-semibold text-sm mb-4">Create New Shipment</h2>

      <ErrorBanner message={err} onDismiss={() => setErr('')} />

      {result && (
        <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 overflow-hidden">
          <div className="px-4 py-3 flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
              <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-emerald-800 text-sm font-semibold">Fulfillment created successfully</p>
              <p className="text-emerald-600 text-xs mt-0.5">
                {result.status === 'PENDING_REVIEW'
                  ? 'Flagged for manual zone review — a logistics manager will validate the address.'
                  : 'Your shipment is now in the system.'}
              </p>
            </div>
          </div>
          <div className="mx-4 mb-3 flex items-center gap-2 px-3 py-2 bg-white rounded-lg border border-emerald-200">
            <span className="text-slate-400 text-xs shrink-0">Fulfillment ID</span>
            <span className="flex-1 font-mono text-sm font-bold text-teal-700 tracking-wide">{result.fulfillmentId}</span>
            <button type="button" onClick={() => navigator.clipboard?.writeText(result.fulfillmentId)}
              className="p-1.5 rounded text-slate-400 hover:text-teal-600 hover:bg-teal-50 transition" title="Copy">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={lbl}>Order ID <span className="text-red-400">*</span></label>
          <input name="orderId" value={form.orderId} onChange={handle} required placeholder="ORD-83421" className={inp} />
        </div>
        <div>
          <label className={lbl}>Merchant <span className="text-red-400">*</span></label>
          <select name="merchantId" value={form.merchantId} onChange={handle} required className={inp}>
            <option value="">Select active merchant…</option>
            {activeMerchants.map(m => (
              <option key={m.id ?? m.merchantId} value={m.id ?? m.merchantId}>{m.name ?? m.id}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className={lbl}>Product / Item Name <span className="text-slate-400 font-normal">(optional)</span></label>
          <input name="productName" value={form.productName} onChange={handle}
            placeholder="e.g. Mobile Phone, Apparel, Electronics" className={inp} />
        </div>
        <div>
          <label className={lbl}>Service Level</label>
          <select name="serviceLevel" value={form.serviceLevel} onChange={handle} className={inp}>
            {['STANDARD','PRIORITY','EXPRESS','SAME_DAY'].map(l => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div>
          <label className={lbl}>Package Weight (kg) <span className="text-red-400">*</span></label>
          <input name="packageWeightKg" type="number" step="0.01" value={form.packageWeightKg}
            onChange={handle} required placeholder="5.0" className={inp} />
        </div>
        <div>
          <label className={lbl}>Volume (m³) <span className="text-slate-400 font-normal">(optional)</span></label>
          <input name="packageVolumeM3" type="number" step="0.001" value={form.packageVolumeM3}
            onChange={handle} placeholder="0.050" className={inp} />
        </div>
        <div>
          <label className={lbl}>Delivery Window Start</label>
          <input name="deliveryWindowStart" type="datetime-local" value={form.deliveryWindowStart} onChange={handle} className={inp} />
        </div>
        <div>
          <label className={lbl}>Delivery Window End</label>
          <input name="deliveryWindowEnd" type="datetime-local" value={form.deliveryWindowEnd} onChange={handle} className={inp} />
        </div>

        {/* Delivery location section */}
        <div className="sm:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wide px-1 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-teal-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
              Delivery Location &amp; Zone
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={lbl}>
                Postal / PIN Code
                <span className="ml-1.5 text-teal-500 font-normal">(zone matching key)</span>
              </label>
              <input name="deliveryPostalCode" value={form.deliveryPostalCode} onChange={handle}
                placeholder="600001" className={`${inp} ${postalBorderCls}`} />
            </div>
            <div>
              <label className={lbl}>Full Delivery Address</label>
              <input name="deliveryAddress" value={form.deliveryAddress} onChange={handle}
                placeholder="12, Anna Salai, Chennai 600018" className={inp} />
            </div>
            <div>
              <label className={lbl}>Latitude <span className="text-slate-400 font-normal">(decimal)</span></label>
              <input name="deliveryLat" type="number" step="any" value={form.deliveryLat}
                onChange={handle} placeholder="13.0478" className={inp} />
            </div>
            <div>
              <label className={lbl}>Longitude <span className="text-slate-400 font-normal">(decimal)</span></label>
              <input name="deliveryLon" type="number" step="any" value={form.deliveryLon}
                onChange={handle} placeholder="80.2536" className={inp} />
            </div>
          </div>
          <div className="mt-3"><ZoneBadge result={zoneResult} checking={zoneChecking} /></div>
          {(zoneResult?.outcomeCode === 'OUT_OF_ZONE' ||
            zoneResult?.outcomeCode === 'INACTIVE_ZONE' ||
            zoneResult?.outcomeCode === 'CAPACITY_EXCEEDED') && (
            <label className="mt-3 flex items-start gap-2 cursor-pointer select-none">
              <input type="checkbox" checked={forceReview} onChange={e => setForceReview(e.target.checked)}
                className="w-3.5 h-3.5 mt-0.5 rounded border-slate-300 text-amber-500 focus:ring-amber-400" />
              <span className="text-amber-700 text-xs leading-relaxed">
                {zoneResult?.outcomeCode === 'CAPACITY_EXCEEDED'
                  ? <>Zone is at capacity. Submit for manual review — order will be saved as{' '}<strong>PENDING_REVIEW</strong> and a logistics manager will allocate capacity.</>
                  : <>Submit anyway for manual review — order will be saved as{' '}<strong>PENDING_REVIEW</strong> and validated by a logistics manager.</>
                }
              </span>
            </label>
          )}
        </div>

        <div className="sm:col-span-2 flex items-center justify-between gap-3 flex-wrap">
          {zoneBlocked && (
            <p className="text-red-600 text-xs flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
              {zoneResult?.outcomeCode === 'CAPACITY_EXCEEDED'
                ? 'Zone has no remaining capacity. Enable manual review to proceed.'
                : 'Address is outside all service zones. Enable manual review to proceed.'}
            </p>
          )}
          <div className="flex-1" />
          <button type="submit" disabled={saving || zoneBlocked}
            className="px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition disabled:opacity-60 disabled:cursor-not-allowed">
            {saving ? 'Submitting…' : 'Create Shipment'}
          </button>
        </div>
      </form>
    </div>
  )
}

// ── Submit Order Tab ──────────────────────────────────────────────────────────
export default function SubmitOrderTab({ activeMerchants }: { activeMerchants: any[] }) {
  return (
    <div className="space-y-6">
      <SingleOrderForm activeMerchants={activeMerchants} />
      <BulkImportPanel activeMerchants={activeMerchants} />
    </div>
  )
}
