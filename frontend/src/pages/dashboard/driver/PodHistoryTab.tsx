import { useState } from 'react'
import StatusPill from '../../../components/StatusPill'
import { driverService } from '../../../api/services/driverService'
import { stopVariant, SpinIcon, CheckIcon, fieldCls } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

export default function PodHistoryTab({ manifests, driverId }: { manifests: any[]; driverId: string }) {
  const allStops = manifests.flatMap(m => (m.stops ?? []).map((s: any) => ({ ...s, manifestId: m.manifestId })))

  const [searchId,     setSearchId]     = useState(allStops[0]?.fulfillmentId ?? '')
  const [loading,      setLoading]      = useState(false)
  const [pod,          setPod]          = useState<any>(null)
  const [err,          setErr]          = useState('')
  const [verifying,    setVerifying]    = useState(false)
  const [verifyResult, setVerifyResult] = useState<any>(null)
  const [verifyErr,    setVerifyErr]    = useState('')

  const loadPod = async () => {
    if (!searchId.trim()) return
    setLoading(true); setErr(''); setPod(null); setVerifyResult(null); setVerifyErr('')
    try {
      const res = await driverService.getPodByFulfillment(searchId.trim())
      setPod(res.data)
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex))
    } finally { setLoading(false) }
  }

  const verifyPod = async () => {
    if (!pod?.podId) return
    setVerifying(true); setVerifyErr(''); setVerifyResult(null)
    try {
      const res = await driverService.verifyPod(pod.podId)
      setVerifyResult(res.data)
    } catch (ex: unknown) {
      setVerifyErr(getErrorMessage(ex))
    } finally { setVerifying(false) }
  }

  return (
    <div className="space-y-6">
      {/* Search card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          </div>
          <div>
            <h3 className="text-slate-800 font-semibold text-sm">POD Lookup</h3>
            <p className="text-slate-400 text-xs">Retrieve submitted proof of delivery by fulfillment ID</p>
          </div>
        </div>

        <div className="flex gap-3">
          {allStops.length > 0 ? (
            <select value={searchId} onChange={e => setSearchId(e.target.value)} className={`flex-1 ${fieldCls} cursor-pointer`}>
              <option value="">— Select fulfillment —</option>
              {allStops.map(s => <option key={s.fulfillmentId} value={s.fulfillmentId}>{s.fulfillmentId}{s.status ? ` (${s.status})` : ''}</option>)}
            </select>
          ) : (
            <input value={searchId} onChange={e => setSearchId(e.target.value)} placeholder="FUL-001" className={`flex-1 ${fieldCls}`} />
          )}
          <button onClick={loadPod} disabled={!searchId.trim() || loading}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition disabled:opacity-50">
            {loading ? <SpinIcon /> : (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
            )}
            Load POD
          </button>
        </div>

        <ErrorBanner message={err} onDismiss={() => setErr('')} />
      </div>

      {/* POD detail card */}
      {pod && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Card header */}
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-xs font-medium uppercase tracking-wide mb-0.5">Proof of Delivery</p>
              <p className="text-slate-800 font-mono text-sm font-bold">{pod.fulfillmentId ?? searchId}</p>
            </div>
            <span className="px-2 py-1 rounded-full bg-teal-100 text-teal-700 text-xs font-semibold">POD #{pod.podId ?? '—'}</span>
          </div>

          <div className="p-6 space-y-5">
            {verifyResult && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                <CheckIcon /> POD verified successfully. {typeof verifyResult === 'string' ? verifyResult : ''}
              </div>
            )}
            {verifyErr && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>
                {verifyErr}
              </div>
            )}

            {/* Stats grid */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Driver ID',     value: pod.driverId ?? driverId },
                { label: 'Qty Delivered', value: pod.quantityDelivered ?? '—' },
                { label: 'Submitted',     value: pod.submittedAt ? new Date(pod.submittedAt).toLocaleDateString() : pod.createdAt ? new Date(pod.createdAt).toLocaleDateString() : '—' },
              ].map(f => (
                <div key={f.label} className="bg-slate-50 rounded-lg p-3.5 border border-slate-100">
                  <p className="text-slate-400 text-[10px] font-medium uppercase tracking-wide">{f.label}</p>
                  <p className="text-slate-800 text-sm font-bold mt-1 truncate" title={String(f.value)}>{f.value}</p>
                </div>
              ))}
            </div>

            {pod.notes && (
              <div>
                <p className="text-slate-500 text-xs font-medium uppercase tracking-wide mb-2">Delivery Notes</p>
                <p className="text-slate-700 text-sm bg-slate-50 rounded-lg px-4 py-3 border border-slate-100">{pod.notes}</p>
              </div>
            )}

            {pod.location && (
              <div>
                <p className="text-slate-500 text-xs font-medium uppercase tracking-wide mb-2">Delivery Location</p>
                <div className="bg-slate-50 rounded-lg px-4 py-3 border border-slate-100">
                  {pod.location.address && <p className="text-slate-800 text-sm">{pod.location.address}</p>}
                  {pod.location.latitude != null && (
                    <p className="font-mono text-xs text-slate-400 mt-0.5">
                      {Number(pod.location.latitude).toFixed(6)}, {Number(pod.location.longitude).toFixed(6)}
                    </p>
                  )}
                </div>
              </div>
            )}

            {pod.signatureUri && (
              <div>
                <p className="text-slate-500 text-xs font-medium uppercase tracking-wide mb-2">Customer Signature</p>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  {pod.signatureUri.startsWith('data:') || pod.signatureUri.startsWith('http') ? (
                    <img src={pod.signatureUri} alt="signature" className="h-24 w-auto object-contain rounded-lg" />
                  ) : (
                    <p className="font-mono text-xs text-slate-600 break-all">{pod.signatureUri}</p>
                  )}
                </div>
              </div>
            )}

            {pod.photoUris && pod.photoUris.length > 0 && (
              <div>
                <p className="text-slate-500 text-xs font-medium uppercase tracking-wide mb-2">Delivery Photos ({pod.photoUris.length})</p>
                <div className="space-y-2">
                  {pod.photoUris.map((uri: string, i: number) => (
                    <div key={i} className="flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                        </svg>
                      </div>
                      <p className="font-mono text-xs text-slate-600 break-all flex-1">{uri}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button onClick={verifyPod} disabled={verifying || !pod.podId}
                className="flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition disabled:opacity-60">
                {verifying ? <SpinIcon /> : <CheckIcon />}
                {verifying ? 'Verifying…' : 'Verify POD'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick access stops */}
      {allStops.length > 0 && !pod && !err && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-slate-800 font-semibold text-sm">Quick Access</h3>
            <p className="text-slate-400 text-xs mt-0.5">Click a stop to load its POD</p>
          </div>
          <div className="divide-y divide-slate-100">
            {allStops.map(s => (
              <div key={s.fulfillmentId}
                className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition cursor-pointer group"
                onClick={() => { setSearchId(s.fulfillmentId); loadPod() }}>
                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${s.status?.toUpperCase() === 'COMPLETED' ? 'bg-emerald-400' : 'bg-slate-200'}`} />
                <span className="font-mono text-xs text-slate-700 flex-1 font-semibold">{s.fulfillmentId}</span>
                <StatusPill status={stopVariant(s.status)} label={s.status ?? 'PENDING'} />
                <svg className="w-4 h-4 text-slate-300 group-hover:text-teal-500 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
