import { useState, useEffect, useCallback } from 'react'
import { pricingService } from '../../../api/services/pricingService'
import { inp, lbl, settlementStatusCls } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

export default function InvoicesTab({ bookings, carriers, myCarrierId }: { bookings: any[]; carriers: any[]; myCarrierId?: string }) {
  const [settlements,   setSettlements]   = useState<any[]>([])
  const [settleLoad,    setSettleLoad]    = useState(true)
  const [settleErr,     setSettleErr]     = useState('')
  const [genCarrierId,  setGenCarrierId]  = useState('')
  const [genStart,      setGenStart]      = useState('')
  const [genEnd,        setGenEnd]        = useState('')
  const [generating,    setGenerating]    = useState(false)
  const [genResult,     setGenResult]     = useState<any>(null)
  const [genErr,        setGenErr]        = useState('')
  const [bkgSearch,     setBkgSearch]     = useState('')
  const [bkgStatus,     setBkgStatus]     = useState('ALL')

  const loadSettlements = useCallback(async () => {
    setSettleLoad(true); setSettleErr('')
    try {
      const res = myCarrierId
        ? await pricingService.getSettlementsByCarrier(myCarrierId)
        : await pricingService.getAllSettlements()
      setSettlements(Array.isArray(res.data) ? res.data : [])
    } catch (ex: unknown) {
      setSettleErr(getErrorMessage(ex))
    } finally { setSettleLoad(false) }
  }, [myCarrierId])

  useEffect(() => { loadSettlements() }, [loadSettlements])

  const generateSettlement = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!genCarrierId || !genStart || !genEnd) return
    setGenerating(true); setGenErr(''); setGenResult(null)
    try {
      const res = await pricingService.generateSettlement({
        carrierId:   genCarrierId,
        periodStart: `${genStart}T00:00:00`,
        periodEnd:   `${genEnd}T23:59:59`,
      })
      setGenResult(res.data)
      loadSettlements()
    } catch (ex: unknown) {
      setGenErr(getErrorMessage(ex))
    } finally { setGenerating(false) }
  }

  const totalBilled   = bookings.reduce((s, b) => s + (Number(b.feeAmount) || 0), 0)
  const uniqueCarrierIds = [...new Set(bookings.map(b => b.carrierId).filter(Boolean))]
  const pendingSettle = settlements.filter(s => ['GENERATED','PENDING','VALIDATED'].includes((s.status ?? '').toUpperCase())).length
  const totalSettled  = settlements.filter(s => ['APPROVED','PAID'].includes((s.status ?? '').toUpperCase()))
    .reduce((s, r) => s + (Number(r.netPayable) || 0), 0)

  const bkgStatusOptions = ['ALL', ...new Set(bookings.map(b => (b.status ?? 'UNKNOWN').toUpperCase()))]
  const filteredBkgs = bookings.filter(b => {
    const matchStatus = bkgStatus === 'ALL' || (b.status ?? '').toUpperCase() === bkgStatus
    const q = bkgSearch.trim().toLowerCase()
    const matchSearch = !q ||
      (b.fulfillmentId ?? '').toLowerCase().includes(q) ||
      (b.carrierId     ?? '').toLowerCase().includes(q) ||
      (b.externalRef   ?? '').toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Bookings',      value: bookings.length,              color: 'text-slate-800',   sub: 'All carrier assignments'  },
          { label: 'Total Billed',        value: `₹${totalBilled.toFixed(2)}`, color: 'text-violet-600',  sub: 'Sum of carrier fees'      },
          { label: 'Total Settled',       value: `₹${totalSettled.toFixed(2)}`,color: 'text-emerald-600', sub: 'Net payable (paid)'       },
          { label: 'Pending Settlements', value: pendingSettle,                color: 'text-amber-600',   sub: 'Awaiting reconciliation'  },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide">{k.label}</p>
            <p className={`text-2xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            <p className="text-slate-400 text-xs mt-0.5">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Carrier Bookings / Invoice Lines */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">Carrier Bookings — Invoice Lines</h2>
            <p className="text-slate-400 text-xs mt-0.5">{bookings.length} total booking{bookings.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <select value={bkgStatus} onChange={e => setBkgStatus(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-violet-500 bg-white text-slate-600">
              {bkgStatusOptions.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none"
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input value={bkgSearch} onChange={e => setBkgSearch(e.target.value)}
                placeholder="Search by ID, carrier, AWB…"
                className="pl-7 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 w-52" />
            </div>
          </div>
        </div>

        {bookings.length === 0 ? (
          <div className="px-6 py-10 text-center text-slate-400 text-sm">No carrier bookings yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Booking ID','Fulfilment ID','Carrier','Status','AWB Ref','Fee','Currency','Booked At'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBkgs.map(b => {
                  const bs = (b.status ?? '').toUpperCase()
                  const bsCls = ['COMPLETED','DELIVERED'].includes(bs)     ? 'bg-emerald-100 text-emerald-700'
                    : ['IN_TRANSIT','CONFIRMED','BOOKED'].includes(bs)      ? 'bg-blue-100 text-blue-700'
                    : bs === 'CANCELLED'                                    ? 'bg-red-100 text-red-700'
                    : 'bg-slate-100 text-slate-600'
                  return (
                    <tr key={b.carrierBookingId ?? b.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono text-slate-400">{b.carrierBookingId ?? b.id ?? '—'}</td>
                      <td className="px-4 py-2.5 font-mono font-bold text-violet-700 whitespace-nowrap">{b.fulfillmentId ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-700 font-medium">{b.carrierId ?? '—'}</td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${bsCls}`}>{b.status ?? '—'}</span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-500">{b.externalRef ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-800 font-bold">
                        {b.feeAmount != null ? Number(b.feeAmount).toFixed(2) : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">{b.currency ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                        {b.bookedAt ? new Date(b.bookedAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  )
                })}
                {filteredBkgs.length === 0 && (
                  <tr><td colSpan={8} className="px-4 py-6 text-center text-slate-400">No bookings match your filters.</td></tr>
                )}
              </tbody>
              {filteredBkgs.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-50 border-t border-slate-200">
                    <td colSpan={5} className="px-4 py-2.5 text-xs text-slate-500 font-semibold">
                      Showing {filteredBkgs.length} of {bookings.length} bookings
                    </td>
                    <td className="px-4 py-2.5 text-xs font-bold text-violet-700">
                      ₹{filteredBkgs.reduce((s, b) => s + (Number(b.feeAmount) || 0), 0).toFixed(2)}
                    </td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>

      {/* Settlement Records */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">Settlement Records</h2>
            <p className="text-slate-400 text-xs mt-0.5">{settlements.length} settlement{settlements.length !== 1 ? 's' : ''}</p>
          </div>
          <button onClick={loadSettlements}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 text-xs hover:bg-slate-50 transition">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            Refresh
          </button>
        </div>
        {settleLoad ? (
          <div className="px-6 py-8 flex justify-center">
            <div className="w-5 h-5 border-2 border-slate-300 border-t-violet-500 rounded-full animate-spin" />
          </div>
        ) : settleErr ? (
          <div className="px-6 py-4"><ErrorBanner message={settleErr} onDismiss={() => setSettleErr('')} /></div>
        ) : settlements.length === 0 ? (
          <div className="px-6 py-10 text-center text-slate-400 text-sm">No settlements generated yet. Use the form below.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['ID','Carrier','Period','Gross Billed','Carrier Fees','Commissions','Net Payable','Status'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {settlements.map(s => (
                  <tr key={s.settlementId ?? s.id ?? s.settleId} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-slate-500">#{s.settlementId ?? s.id ?? s.settleId}</td>
                    <td className="px-4 py-2.5 text-slate-700 font-medium">{s.carrierId ?? '—'}</td>
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                      {s.periodStart ? new Date(s.periodStart).toLocaleDateString() : '—'}
                      {' – '}
                      {s.periodEnd   ? new Date(s.periodEnd).toLocaleDateString()   : '—'}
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
            </table>
          </div>
        )}
      </div>

      {/* Generate Settlement — hidden for CARRIER_MANAGER (admin/finance only) */}
      {!myCarrierId && <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-slate-800 font-semibold text-sm">Generate Settlement / Submit Invoice</h2>
          <p className="text-slate-400 text-xs mt-0.5">
            Auto-aggregate carrier bookings for a period into a settlement record for reconciliation
          </p>
        </div>
        <form onSubmit={generateSettlement} className="p-6 space-y-4">
          <ErrorBanner message={genErr} onDismiss={() => setGenErr('')} />
          {genResult && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
              <p className="text-emerald-800 text-sm font-semibold">Settlement generated successfully</p>
              <p className="text-emerald-600 text-xs mt-0.5">
                ID: <span className="font-mono font-bold">#{genResult.settlementId ?? genResult.id ?? genResult.settleId}</span>
                {genResult.netPayable != null && ` · Net payable: ₹${Number(genResult.netPayable).toFixed(2)}`}
              </p>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={lbl}>Carrier ID <span className="text-red-400">*</span></label>
              {myCarrierId ? (
                <input value={myCarrierId} readOnly className={`${inp} bg-slate-50 cursor-not-allowed text-slate-500`} />
              ) : (
                <select value={genCarrierId} onChange={e => setGenCarrierId(e.target.value)} required className={inp}>
                  <option value="">Select carrier…</option>
                  {uniqueCarrierIds.map(c => <option key={c} value={c}>{c}</option>)}
                  {carriers.filter(c => !uniqueCarrierIds.includes(c.carrierId)).map(c => (
                    <option key={c.carrierId} value={c.carrierId}>{c.carrierId} — {c.name}</option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className={lbl}>Period Start <span className="text-red-400">*</span></label>
              <input type="date" value={genStart} onChange={e => setGenStart(e.target.value)} required className={inp} />
            </div>
            <div>
              <label className={lbl}>Period End <span className="text-red-400">*</span></label>
              <input type="date" value={genEnd} onChange={e => setGenEnd(e.target.value)} required className={inp} />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={generating}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium disabled:opacity-60 transition">
              {generating ? (
                <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Generating…</>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  Generate Settlement
                </>
              )}
            </button>
          </div>
        </form>
      </div>}
    </div>
  )
}
