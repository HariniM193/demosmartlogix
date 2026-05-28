import { useState, useEffect, useCallback } from 'react'
import { pricingService } from '../../../api/services/pricingService'
import StatusPill from '../../../components/StatusPill'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

const INSPECTION_STATUSES = ['INSPECTED', 'RESTOCKED', 'REFUNDED', 'SCRAPPED']

function returnStatusVariant(s: string) {
  const u = (s ?? '').toUpperCase()
  if (['REFUNDED', 'RESTOCKED', 'COMPLETED'].includes(u)) return 'success'
  if (['REJECTED', 'SCRAPPED', 'CANCELLED'].includes(u))  return 'error'
  if (['INSPECTED'].includes(u))                           return 'info'
  return 'pending'
}

export default function ReturnsAdminTab() {
  const [returns,     setReturns]     = useState<any[]>([])
  const [loading,     setLoading]     = useState(true)
  const [fetchErr,    setFetchErr]    = useState('')

  // Inspect modal state
  const [modalRet,    setModalRet]    = useState<any>(null)
  const [resultJson,  setResultJson]  = useState('{}')
  const [newStatus,   setNewStatus]   = useState('INSPECTED')
  const [submitting,  setSubmitting]  = useState(false)
  const [submitErr,   setSubmitErr]   = useState('')
  const [submitOk,    setSubmitOk]    = useState(false)

  const load = useCallback(async () => {
    setLoading(true); setFetchErr('')
    try {
      const res = await pricingService.getAllReturns()
      setReturns(Array.isArray(res.data) ? res.data : [])
    } catch (ex: unknown) {
      setFetchErr(getErrorMessage(ex))
      setReturns([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const openInspect = (r: any) => {
    setModalRet(r)
    setResultJson('{}')
    setNewStatus('INSPECTED')
    setSubmitErr(''); setSubmitOk(false)
  }

  const submitInspect = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!modalRet) return
    setSubmitting(true); setSubmitErr('')
    try {
      await pricingService.inspectReturn(modalRet.returnId, { resultJson, status: newStatus })
      setSubmitOk(true)
      load()
      setTimeout(() => setModalRet(null), 1800)
    } catch (ex: unknown) {
      setSubmitErr(getErrorMessage(ex))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Inspect modal */}
      {modalRet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-white font-semibold text-sm">Inspect Return</h3>
                <p className="text-white/70 text-xs mt-0.5">Return #{modalRet.returnId} · {modalRet.fulfillmentId}</p>
              </div>
              <button onClick={() => setModalRet(null)} className="text-white/70 hover:text-white transition">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={submitInspect} className="p-6 space-y-4">
              {submitOk ? (
                <div className="flex flex-col items-center py-4 gap-3 text-center">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                    <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="text-slate-700 font-semibold">Inspection saved!</p>
                </div>
              ) : (
                <>
                  <ErrorBanner message={submitErr} onDismiss={() => setSubmitErr('')} />
                  {modalRet.customerNote && (
                    <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
                      <p className="text-xs font-semibold text-amber-700 mb-1">Customer Note</p>
                      <p className="text-amber-800 text-sm">{modalRet.customerNote}</p>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Disposition</label>
                    <select value={newStatus} onChange={e => setNewStatus(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {INSPECTION_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Inspection Notes (JSON)</label>
                    <textarea value={resultJson} onChange={e => setResultJson(e.target.value)}
                      rows={3} placeholder='{"condition":"good","items":1}'
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="flex gap-3 pt-1">
                    <button type="button" onClick={() => setModalRet(null)}
                      className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
                      Cancel
                    </button>
                    <button type="submit" disabled={submitting}
                      className="flex-1 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-700 text-white text-sm font-semibold disabled:opacity-60 transition">
                      {submitting ? 'Saving…' : 'Save Inspection'}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">All Return Requests</h2>
            <p className="text-slate-400 text-xs mt-0.5">
              {loading ? 'Loading…' : `${returns.length} return${returns.length !== 1 ? 's' : ''}`}
            </p>
          </div>
          <button onClick={load} disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 text-xs hover:bg-slate-50 transition disabled:opacity-50">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            Refresh
          </button>
        </div>

        <ErrorBanner message={fetchErr} onDismiss={() => setFetchErr('')} />

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-5 h-5 border-2 border-slate-300 border-t-blue-500 rounded-full animate-spin" />
          </div>
        ) : returns.length === 0 ? (
          <div className="flex flex-col items-center py-10 gap-2 text-center px-6">
            <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
            </svg>
            <p className="text-slate-500 text-sm font-medium">No return requests</p>
            <p className="text-slate-400 text-xs">Return requests from customers will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Return ID', 'Order Ref', 'Status', 'Customer Note', 'Pickup Window', 'Received At', 'Action'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returns.map((r: any) => (
                  <tr key={r.returnId} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-slate-700">#{r.returnId}</td>
                    <td className="px-4 py-3 font-mono text-pink-700 font-semibold">{r.fulfillmentId ?? '—'}</td>
                    <td className="px-4 py-3">
                      <StatusPill status={returnStatusVariant(r.status)} label={r.status ?? '—'} />
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-[200px]">
                      {r.customerNote
                        ? <span className="inline-block max-w-[180px] truncate align-middle" title={r.customerNote}>{r.customerNote}</span>
                        : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {r.pickupWindowStart ? new Date(r.pickupWindowStart).toLocaleString() : '—'}
                      {r.pickupWindowEnd   ? ` → ${new Date(r.pickupWindowEnd).toLocaleString()}` : ''}
                    </td>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                      {r.receivedAt ? new Date(r.receivedAt).toLocaleString() : 'Awaiting pickup'}
                    </td>
                    <td className="px-4 py-3">
                      {!['REFUNDED','RESTOCKED','COMPLETED','CANCELLED','SCRAPPED'].includes((r.status ?? '').toUpperCase()) && (
                        <button onClick={() => openInspect(r)}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition whitespace-nowrap">
                          Inspect
                        </button>
                      )}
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
