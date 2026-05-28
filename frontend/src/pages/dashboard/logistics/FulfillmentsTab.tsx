import { useState, useEffect, useCallback, useRef } from 'react'
import StatusPill from '../../../components/StatusPill'
import { managerService } from '../../../api/services/managerService'
import { useAuth } from '../../../context/AuthContext'
import { inp, lbl, ModalShell, fulfillmentStatusVariant } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

const SERVICE_LEVELS = ['STANDARD', 'EXPRESS', 'SAME_DAY', 'NEXT_DAY', 'ECONOMY']

function IngestModal({ merchants, onClose, onSaved }: {
  merchants: any[]; onClose: () => void; onSaved: () => void
}) {
  const [orderId,      setOrderId]      = useState('')
  const [merchantId,   setMerchantId]   = useState('')
  const [serviceLevel, setServiceLevel] = useState('STANDARD')
  const [weightKg,     setWeightKg]     = useState('')
  const [address,      setAddress]      = useState('')
  const [postalCode,   setPostalCode]   = useState('')
  const [lat,          setLat]          = useState('')
  const [lon,          setLon]          = useState('')
  const [winStart,     setWinStart]     = useState('')
  const [winEnd,       setWinEnd]       = useState('')
  const [forceReview,  setForceReview]  = useState(false)
  const [saving,       setSaving]       = useState(false)
  const [err,          setErr]          = useState('')
  const [result,       setResult]       = useState<any>(null)

  const [zoneStatus, setZoneStatus] = useState<string>('')
  const [zoneName,   setZoneName]   = useState<string>('')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const runZoneCheck = useCallback((postal: string, la: string, lo: string) => {
    if (!postal && (!la || !lo)) { setZoneStatus(''); return }
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      try {
        const params: Record<string, any> = {}
        if (postal) params.postalCode = postal
        if (la && lo) { params.lat = Number(la); params.lon = Number(lo) }
        const res = await managerService.zoneCheck(params)
        setZoneStatus(res.data.outcomeCode ?? '')
        setZoneName(res.data.zoneName ?? '')
      } catch { setZoneStatus('') }
    }, 600)
  }, [])

  useEffect(() => { runZoneCheck(postalCode, lat, lon) }, [postalCode, lat, lon, runZoneCheck])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setErr(''); setResult(null)
    try {
      const res = await managerService.ingestFulfillment({
        orderId,
        merchantId:         Number(merchantId),
        serviceLevel,
        packageWeightKg:    Number(weightKg),
        deliveryAddress:    address    || null,
        deliveryPostalCode: postalCode || null,
        deliveryLat:        lat  ? Number(lat)  : null,
        deliveryLon:        lon  ? Number(lon)  : null,
        deliveryWindowStart: winStart ? winStart : null,
        deliveryWindowEnd:   winEnd   ? winEnd   : null,
        channel:            'REST',
        forceReview,
      })
      setResult(res.data)
      onSaved()
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  const zoneBadgeCls = zoneStatus === 'IN_ZONE'          ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
    : zoneStatus === 'OUT_OF_ZONE'       ? 'bg-red-100 text-red-700 border-red-200'
    : zoneStatus === 'CAPACITY_EXCEEDED' ? 'bg-amber-100 text-amber-700 border-amber-200'
    : zoneStatus === 'INACTIVE_ZONE'     ? 'bg-slate-100 text-slate-600 border-slate-200'
    : ''

  return (
    <ModalShell title="New Fulfillment" sub="Ingest order via v1 pipeline — zone check + SLA + capacity" onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={err} onDismiss={() => setErr('')} />
        {result && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
            <p className="text-emerald-800 text-sm font-semibold">Order ingested successfully</p>
            <p className="text-emerald-600 text-xs mt-0.5 font-mono">
              Fulfilment ID: {result.fulfillmentId ?? result.id}
            </p>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Order ID <span className="text-red-400">*</span></label>
            <input value={orderId} onChange={e => setOrderId(e.target.value)} required
              placeholder="ORD-20240001" className={`${inp} font-mono`} />
          </div>
          <div>
            <label className={lbl}>Merchant <span className="text-red-400">*</span></label>
            <select value={merchantId} onChange={e => setMerchantId(e.target.value)} required className={inp}>
              <option value="">Select merchant…</option>
              {merchants.map(m => (
                <option key={m.merchantId ?? m.id} value={m.merchantId ?? m.id}>
                  {m.name ?? m.merchantId ?? m.id}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={lbl}>Service Level <span className="text-red-400">*</span></label>
            <select value={serviceLevel} onChange={e => setServiceLevel(e.target.value)} className={inp}>
              {SERVICE_LEVELS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Package Weight (kg) <span className="text-red-400">*</span></label>
            <input type="number" step="any" min="0" value={weightKg} onChange={e => setWeightKg(e.target.value)} required
              placeholder="2.5" className={inp} />
          </div>
        </div>

        {/* Address / zone */}
        <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-600">Delivery Location</p>
            {zoneStatus && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${zoneBadgeCls}`}>
                {zoneStatus}{zoneName ? ` · ${zoneName}` : ''}
              </span>
            )}
          </div>
          <div>
            <label className={lbl}>Delivery Address</label>
            <input value={address} onChange={e => setAddress(e.target.value)}
              placeholder="12, Anna Salai, Chennai 600002" className={inp} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={lbl}>Postal Code</label>
              <input value={postalCode} onChange={e => setPostalCode(e.target.value)}
                placeholder="600002" className={inp} />
            </div>
            <div>
              <label className={lbl}>Latitude</label>
              <input type="number" step="any" value={lat} onChange={e => setLat(e.target.value)}
                placeholder="13.0827" className={inp} />
            </div>
            <div>
              <label className={lbl}>Longitude</label>
              <input type="number" step="any" value={lon} onChange={e => setLon(e.target.value)}
                placeholder="80.2707" className={inp} />
            </div>
          </div>
        </div>

        {/* Delivery window */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={lbl}>Window Start <span className="text-slate-400 font-normal">(optional)</span></label>
            <input type="datetime-local" value={winStart} onChange={e => setWinStart(e.target.value)} className={inp} />
          </div>
          <div>
            <label className={lbl}>Window End <span className="text-slate-400 font-normal">(optional)</span></label>
            <input type="datetime-local" value={winEnd} onChange={e => setWinEnd(e.target.value)} className={inp} />
          </div>
        </div>

        {/* Force review */}
        <label className="flex items-center gap-2.5 cursor-pointer select-none">
          <input type="checkbox" checked={forceReview} onChange={e => setForceReview(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-400" />
          <span className="text-sm text-slate-600">
            Force review <span className="text-slate-400 text-xs">(bypass zone failure — marks order for manual approval)</span>
          </span>
        </label>

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
          <button type="submit" disabled={saving}
            className="flex items-center gap-2 px-5 py-2 text-sm font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition disabled:opacity-50">
            {saving ? (
              <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Ingesting…</>
            ) : 'Ingest Order'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

export default function FulfillmentsTab({ fulfillments, merchants, onRefresh }: {
  fulfillments: any[]; merchants: any[]; onRefresh: () => void
}) {
  const { user }      = useAuth()
  const role          = user?.role?.toUpperCase() ?? ''
  const canFulfil     = ['LOGISTICS_MANAGER', 'ADMIN'].includes(role)

  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search,       setSearch]       = useState('')
  const [selected,     setSelected]     = useState<any>(null)
  const [ingestOpen,   setIngestOpen]   = useState(false)
  const [fulfilling,   setFulfilling]   = useState(false)
  const [fulfilErr,    setFulfilErr]    = useState('')

  const markFulfilled = async (fid: string) => {
    setFulfilling(true); setFulfilErr('')
    try {
      await managerService.fulfillOrder(fid)
      onRefresh()
      setSelected(null)
    } catch (e: unknown) {
      setFulfilErr(getErrorMessage(e))
    } finally { setFulfilling(false) }
  }

  const allStatuses = ['ALL', ...new Set(fulfillments.map(f => (f.status ?? 'UNKNOWN').toUpperCase()))]

  const filtered = fulfillments.filter(f => {
    const matchStatus = statusFilter === 'ALL' || (f.status ?? '').toUpperCase() === statusFilter
    const q = search.trim().toLowerCase()
    const matchSearch = !q ||
      (f.fulfillmentId ?? f.id ?? '').toString().toLowerCase().includes(q) ||
      String(f.merchantId ?? '').toLowerCase().includes(q) ||
      (f.deliveryPostalCode ?? '').toLowerCase().includes(q) ||
      (f.serviceLevel ?? '').toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  const merchantName = (mid: any) => {
    const m = merchants.find(m => (m.merchantId ?? m.id) === mid || String(m.merchantId ?? m.id) === String(mid))
    return m?.name ?? String(mid ?? '—')
  }

  return (
    <div className="space-y-4">
      {ingestOpen && (
        <IngestModal
          merchants={merchants}
          onClose={() => setIngestOpen(false)}
          onSaved={() => { setIngestOpen(false); onRefresh() }}
        />
      )}

      {/* Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white text-slate-600">
          {allStatuses.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="relative">
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by ID, merchant, postal…"
            className="pl-7 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 w-56" />
        </div>
        <span className="text-slate-400 text-xs">{filtered.length} order{filtered.length !== 1 ? 's' : ''}</span>
        <button onClick={() => setIngestOpen(true)}
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Fulfillment
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            {fulfillments.length === 0 ? 'No fulfillments yet — use New Fulfillment to create one.' : 'No orders match your filters.'}
          </div>
        ) : (
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Fulfilment ID','Merchant','Status','Service Level','Weight','Postal','Created'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(f => {
                  const fid = f.fulfillmentId ?? f.id
                  const isSelected = (selected?.fulfillmentId ?? selected?.id) === fid
                  return (
                    <tr key={fid} onClick={() => setSelected(isSelected ? null : f)}
                      className={`cursor-pointer transition-colors ${isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'}`}>
                      <td className="px-4 py-2.5 font-mono font-bold text-blue-700 whitespace-nowrap">
                        {isSelected && <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-500 mr-1.5 mb-0.5" />}
                        {fid}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{merchantName(f.merchantId)}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <StatusPill status={fulfillmentStatusVariant(f.status)} label={f.status ?? '—'} />
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{f.serviceLevel ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {f.packageWeightKg != null ? `${f.packageWeightKg} kg` : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 font-mono">{f.deliveryPostalCode ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                        {(f.createdAt ?? f.requestedAt) ? new Date(f.createdAt ?? f.requestedAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail panel */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        {!selected ? (
          <p className="text-slate-400 text-xs text-center py-4">← Select a row above to view fulfilment details.</p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="font-mono font-bold text-blue-700 text-base">{selected.fulfillmentId ?? selected.id}</p>
                <p className="text-slate-400 text-xs mt-0.5">Fulfilment Details</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusPill status={fulfillmentStatusVariant(selected.status)} label={selected.status ?? '—'} />
                {canFulfil && (selected.status ?? '').toUpperCase() === 'MERCHANT_APPROVED' && (
                  <button
                    onClick={() => markFulfilled(selected.fulfillmentId ?? selected.id)}
                    disabled={fulfilling}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold disabled:opacity-60 transition">
                    {fulfilling ? (
                      <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Releasing…</>
                    ) : (
                      <><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
                      </svg>Release to Dispatch</>
                    )}
                  </button>
                )}
              </div>
            </div>
            <ErrorBanner message={fulfilErr} onDismiss={() => setFulfilErr('')} />
            {canFulfil && (selected.status ?? '').toUpperCase() === 'MERCHANT_APPROVED' && (
              <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-indigo-50 border border-indigo-200">
                <svg className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                </svg>
                <p className="text-indigo-700 text-xs">
                  <span className="font-semibold">Merchant Approved — </span>
                  Stock confirmed. Click <strong>Release to Dispatch</strong> to move this order to <strong>PENDING</strong> status.
                  The dispatcher can then assign it to a manifest and schedule carrier delivery.
                </p>
              </div>
            )}

            {/* Carrier banner */}
            {selected._cb && (
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-3 flex items-center gap-3 flex-wrap">
                <svg className="w-4 h-4 text-indigo-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
                </svg>
                <div className="flex-1 min-w-0 text-xs">
                  <span className="font-semibold text-indigo-800">Carrier: {selected._cb.carrierId}</span>
                  {selected._cb.externalRef && <span className="text-indigo-600 ml-2">AWB: {selected._cb.externalRef}</span>}
                  {selected._cb.feeAmount != null && <span className="text-indigo-600 ml-2">Fee: ₹{Number(selected._cb.feeAmount).toFixed(2)}</span>}
                </div>
                <StatusPill status={fulfillmentStatusVariant(selected._cb.status)} label={selected._cb.status ?? '—'} />
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                { l: 'Merchant',      v: merchantName(selected.merchantId)  },
                { l: 'Service Level', v: selected.serviceLevel ?? '—'       },
                { l: 'Weight',        v: selected.packageWeightKg != null ? `${selected.packageWeightKg} kg` : '—' },
                { l: 'Postal Code',   v: selected.deliveryPostalCode ?? '—' },
                { l: 'Lat / Lon',     v: selected.deliveryLat != null ? `${selected.deliveryLat}, ${selected.deliveryLon}` : '—' },
                { l: 'Created',       v: (selected.createdAt ?? selected.requestedAt) ? new Date(selected.createdAt ?? selected.requestedAt).toLocaleString() : '—' },
                { l: 'Window Start',  v: selected.deliveryWindowStart ? new Date(selected.deliveryWindowStart).toLocaleString() : '—' },
                { l: 'Window End',    v: selected.deliveryWindowEnd   ? new Date(selected.deliveryWindowEnd).toLocaleString()   : '—' },
              ].map(({ l, v }) => (
                <div key={l}>
                  <p className="text-slate-400">{l}</p>
                  <p className="text-slate-700 font-medium mt-0.5">{v}</p>
                </div>
              ))}
            </div>

            {selected.deliveryAddress && (
              <div className="bg-slate-50 rounded-lg px-4 py-3 border border-slate-200 text-xs">
                <p className="text-slate-400 mb-0.5">Delivery Address</p>
                <p className="text-slate-700">{selected.deliveryAddress}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
