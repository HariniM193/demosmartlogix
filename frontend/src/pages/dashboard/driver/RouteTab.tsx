import { useState, useEffect } from 'react'
import StatusPill from '../../../components/StatusPill'
import { manifestService } from '../../../api/services/manifestService'
import { driverService } from '../../../api/services/driverService'
import { managerService } from '../../../api/services/managerService'
import { fnvHash, stopVariant, manifestVariant, SpinIcon, XIcon, CheckIcon, fieldCls } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── POD Capture Modal ─────────────────────────────────────────────────────────
interface PodModalProps { stop: any; driverId: string; onClose: () => void; onSubmitted: (id: string) => void }

function PodModal({ stop, driverId, onClose, onSubmitted }: PodModalProps) {
  const [sigFile,    setSigFile]    = useState<File | null>(null)
  const [sigPreview, setSigPreview] = useState('')
  const [sigUri,     setSigUri]     = useState('')
  const [photoFile,  setPhotoFile]  = useState<File | null>(null)
  const [photoUri,   setPhotoUri]   = useState('')
  const [notes,      setNotes]      = useState('')
  const [qty,        setQty]        = useState('1')
  const [saving,     setSaving]     = useState(false)
  const [err,        setErr]        = useState('')

  const handleSigUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setSigFile(file)
    const hash = fnvHash(file.name + file.size + Date.now())
    setSigUri(`https://cdn.smartlogix.io/pod/sig/${hash}`)
    const reader = new FileReader()
    reader.onload = ev => setSigPreview((ev.target?.result as string) ?? '')
    reader.readAsDataURL(file)
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoFile(file)
    const hash = fnvHash(file.name + file.size + Date.now())
    setPhotoUri(`https://cdn.smartlogix.io/pod/photo/${hash}`)
  }

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      const lat = stop.latitude  != null ? Number(stop.latitude)  : null
      const lng = stop.longitude != null ? Number(stop.longitude) : null
      const body: Record<string, any> = {
        fulfillmentId:     stop.fulfillmentId,
        driverId,
        photoUris:         photoUri ? [photoUri] : [],
        signatureUri:      sigUri || null,
        quantityDelivered: Number(qty) || 1,
        notes:             notes.trim() || null,
      }
      if (lat !== null && lng !== null) body.location = { latitude: lat, longitude: lng, address: '' }
      await driverService.submitPod(body)
      onSubmitted(stop.fulfillmentId)
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
              </svg>
            </div>
            <div>
              <h3 className="text-slate-800 font-semibold text-sm">Proof of Delivery</h3>
              <p className="text-slate-400 text-xs font-mono">{stop.fulfillmentId}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition">
            <XIcon cls="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
            <ErrorBanner message={err} onDismiss={() => setErr('')} variant="error" />

            {/* Signature upload */}
            <div>
              <p className="text-slate-600 text-xs font-semibold uppercase tracking-wide mb-2">
                Customer Signature <span className="text-red-500 normal-case font-normal">required</span>
              </p>
              {sigPreview ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
                  <img src={sigPreview} alt="signature" className="h-14 w-auto rounded-lg object-contain border border-emerald-200 bg-white shadow-sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-semibold">
                      <CheckIcon /> Signature captured
                    </div>
                    <p className="text-slate-400 text-[10px] mt-1 font-mono break-all leading-relaxed">{sigUri}</p>
                    <button type="button" onClick={() => { setSigFile(null); setSigPreview(''); setSigUri('') }}
                      className="text-red-500 hover:text-red-700 text-[10px] mt-1.5 transition font-medium">
                      ↺ Re-upload
                    </button>
                  </div>
                </div>
              ) : (
                <label className="block rounded-lg border-2 border-dashed border-slate-200 bg-slate-50 hover:border-teal-300 hover:bg-teal-50/40 transition cursor-pointer p-6">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                      <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                      </svg>
                    </div>
                    <p className="text-slate-600 text-sm font-medium">Tap to upload signature photo</p>
                    <p className="text-slate-400 text-xs">JPG, PNG, WEBP</p>
                  </div>
                  <input type="file" accept="image/*" className="sr-only" onChange={handleSigUpload} />
                </label>
              )}
            </div>

            {/* Delivery photo */}
            <div>
              <p className="text-slate-600 text-xs font-semibold uppercase tracking-wide mb-2">
                Delivery Photo <span className="text-slate-400 normal-case font-normal">optional</span>
              </p>
              {photoFile ? (
                <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-50 border border-blue-200">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-blue-700 text-xs font-semibold truncate">{photoFile.name}</p>
                    <p className="text-slate-400 text-[10px] font-mono truncate mt-0.5">{photoUri}</p>
                  </div>
                  <button type="button" onClick={() => { setPhotoFile(null); setPhotoUri('') }}
                    className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-slate-400 hover:text-red-500 transition shadow-sm shrink-0">
                    <XIcon cls="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <label className="flex items-center gap-3 px-4 py-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50/40 transition cursor-pointer">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                    </svg>
                  </div>
                  <span className="text-slate-500 text-sm">Upload delivery photo</span>
                  <input type="file" accept="image/*" className="sr-only" onChange={handlePhotoUpload} />
                </label>
              )}
            </div>

            {/* Qty + Notes */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-500 text-xs font-medium block mb-1.5">Qty Delivered</label>
                <input type="number" min={1} value={qty} onChange={e => setQty(e.target.value)} className={fieldCls} />
              </div>
              <div>
                <label className="text-slate-500 text-xs font-medium block mb-1.5">Notes</label>
                <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Left at door…" className={fieldCls} />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
            <button type="button" onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={!sigFile || saving}
              className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition disabled:opacity-60">
              {saving ? 'Submitting…' : 'Submit POD'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Exception Report Modal ────────────────────────────────────────────────────
interface ExceptionModalProps { stop: any; driverId: string; onClose: () => void; onReported: () => void }

const FALLBACK_REASON_CODES = [
  'ACCESS_DENIED', 'NOT_HOME', 'DAMAGED_GOODS', 'WRONG_ADDRESS', 'REFUSED_DELIVERY',
  'ADDRESS_NOT_FOUND', 'VEHICLE_BREAKDOWN', 'WEATHER_DELAY', 'CUSTOMER_UNAVAILABLE', 'OTHER',
]

function ExceptionModal({ stop, driverId, onClose, onReported }: ExceptionModalProps) {
  const [reasonCodes, setReasonCodes] = useState<string[]>(FALLBACK_REASON_CODES)
  const [form,   setForm]   = useState({ reasonCode: 'ACCESS_DENIED', notes: '' })
  const [saving, setSaving] = useState(false)
  const [err,    setErr]    = useState('')

  useEffect(() => {
    driverService.getReasonCodes()
      .then(r => {
        const codes = (r.data ?? []).map((c: any) =>
          typeof c === 'string' ? c : (c.code ?? c.name ?? String(c))
        ).filter(Boolean)
        if (codes.length > 0) {
          setReasonCodes(codes)
          setForm(f => ({ ...f, reasonCode: codes[0] }))
        }
      })
      .catch(() => {})
  }, [])

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      await driverService.reportException({
        fulfillmentId: stop.fulfillmentId,
        driverId,
        reasonCode: form.reasonCode,
        notes: form.notes,
      })
      onReported()
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            </div>
            <div>
              <h3 className="text-slate-800 font-semibold text-sm">Report Exception</h3>
              <p className="text-slate-400 text-xs font-mono">{stop.fulfillmentId}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition">
            <XIcon cls="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="p-6 space-y-4">
            <ErrorBanner message={err} onDismiss={() => setErr('')} variant="error" />
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Reason Code</label>
              <select value={form.reasonCode} onChange={e => setForm(f => ({ ...f, reasonCode: e.target.value }))}
                className={`${fieldCls} cursor-pointer`}>
                {reasonCodes.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Notes</label>
              <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                rows={3} placeholder="Describe the issue in detail…"
                className={`${fieldCls} resize-none`} />
            </div>
          </div>
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
            <button type="button" onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition disabled:opacity-60">
              {saving ? 'Reporting…' : 'Report Exception'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Route Tab ─────────────────────────────────────────────────────────────────
export default function RouteTab({ manifests, driverId, isAdmin, onRefresh }: {
  manifests: any[]; driverId: string; isAdmin: boolean; onRefresh: () => void
}) {
  const [selectedId,    setSelectedId]    = useState<any>(() => manifests[0]?.manifestId ?? null)
  const [podStop,       setPodStop]       = useState<any>(null)
  const [exceptionStop, setExceptionStop] = useState<any>(null)
  const [podDone,       setPodDone]       = useState<Record<string, boolean>>({})
  const [completing,    setCompleting]    = useState<any>(null)
  const [startingTrip,  setStartingTrip]  = useState(false)
  const [actionError,   setActionError]   = useState('')
  const [addressMap,    setAddressMap]    = useState<Record<string, string>>({})

  useEffect(() => {
    if (!selectedId && manifests.length > 0) setSelectedId(manifests[0].manifestId)
  }, [manifests, selectedId])

  // Fetch delivery addresses for each stop from the fulfillment service so
  // drivers see a human-readable address rather than only coordinates.
  useEffect(() => {
    const activeManifestStops: any[] =
      (manifests.find((m: any) => m.manifestId === selectedId)?.stops ?? [])
    if (activeManifestStops.length === 0) return
    const ids: string[] = activeManifestStops
      .map((s: any) => s.fulfillmentId)
      .filter(Boolean)
    if (ids.length === 0) return

    Promise.allSettled(
      ids.map((fid: string) =>
        managerService.getFulfillment(fid).then((r: any) => ({ fid, data: r.data }))
      )
    ).then((results: PromiseSettledResult<{ fid: string; data: any }>[]) => {
      const map: Record<string, string> = {}
      results.forEach(res => {
        if (res.status === 'fulfilled') {
          const { fid, data } = res.value
          const addr: string =
            data?.deliveryAddress ??
            data?.address ??
            data?.customerAddress ??
            data?.streetAddress ??
            ''
          if (addr) map[fid] = addr
        }
      })
      setAddressMap(map)
    })
  }, [selectedId, manifests])

  const activeManifest = manifests.find(m => m.manifestId === selectedId) ?? null
  const stops = activeManifest?.stops ?? []
  const completedCount = stops.filter((s: any) => s.status?.toUpperCase() === 'COMPLETED').length

  const handleStartTrip = async () => {
    if (!selectedId) return
    setStartingTrip(true); setActionError('')
    try { await manifestService.startTrip(selectedId); onRefresh() }
    catch (e: unknown) { setActionError(getErrorMessage(e)) }
    finally { setStartingTrip(false) }
  }

  const handleCompleteStop = async (fulfillmentId: string) => {
    const manifestStatus = activeManifest?.status?.toUpperCase() ?? ''
    if (manifestStatus !== 'STARTED' && manifestStatus !== 'IN_TRANSIT') {
      setActionError('Trip not started — click "Start Trip" first before marking stops complete.')
      return
    }
    setCompleting(fulfillmentId); setActionError('')
    try { await manifestService.completeStop(selectedId, fulfillmentId); onRefresh() }
    catch (e: unknown) { setActionError(getErrorMessage(e)) }
    finally { setCompleting(null) }
  }

  return (
    <div className="space-y-4">
      {podStop && (
        <PodModal
          stop={podStop}
          driverId={driverId}
          onClose={() => setPodStop(null)}
          onSubmitted={id => { setPodDone(p => ({ ...p, [id]: true })); setPodStop(null); onRefresh() }}
        />
      )}
      {exceptionStop && (
        <ExceptionModal
          stop={exceptionStop}
          driverId={driverId}
          onClose={() => setExceptionStop(null)}
          onReported={() => { setExceptionStop(null); onRefresh() }}
        />
      )}

      <ErrorBanner message={actionError} onDismiss={() => setActionError('')} variant="error" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* ── Manifest list ── */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-slate-800 font-semibold text-sm">{isAdmin ? 'All Manifests' : 'My Manifests'}</h2>
              <p className="text-slate-400 text-xs mt-0.5">{manifests.length} {isAdmin ? 'total' : 'assigned'}</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center">
              <svg className="w-4 h-4 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c-.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
              </svg>
            </div>
          </div>

          {manifests.length === 0 ? (
            <div className="py-14 text-center px-5 space-y-2">
              <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c-.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
                </svg>
              </div>
              <p className="text-slate-600 text-sm font-medium">{isAdmin ? 'No manifests found' : 'No manifests assigned'}</p>
              <p className="text-slate-400 text-xs">{isAdmin ? 'Manifests appear once dispatchers generate routes.' : 'Contact your dispatcher to be assigned a route.'}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[60vh] overflow-y-auto">
              {manifests.map(m => {
                const isActive = selectedId === m.manifestId
                return (
                  <button key={m.manifestId} onClick={() => setSelectedId(m.manifestId)}
                    className={`w-full text-left px-5 py-4 hover:bg-slate-50 transition-all duration-150 ${isActive ? 'bg-teal-50 border-l-2 border-teal-600' : 'border-l-2 border-transparent'}`}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="font-mono text-xs font-bold text-slate-800 truncate">#{String(m.manifestId).slice(0, 14)}</p>
                      <StatusPill status={manifestVariant(m.status)} label={m.status ?? '—'} />
                    </div>
                    <div className="flex items-center gap-3 text-slate-400 text-xs">
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" /></svg>
                        {m.stops?.length ?? 0} stops
                      </span>
                      {m.scheduledDate && <span>{m.scheduledDate}</span>}
                    </div>
                    {isAdmin && m.driverId && (
                      <p className="text-teal-600 text-[10px] font-mono mt-1 truncate">↳ {m.driverId}</p>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* ── Stop sequence ── */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {!activeManifest ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4 text-center px-6">
              <div className="w-14 h-14 rounded-xl bg-slate-50 flex items-center justify-center">
                <svg className="w-7 h-7 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c-.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
                </svg>
              </div>
              <div>
                <p className="text-slate-500 text-sm font-medium">Select a manifest</p>
                <p className="text-slate-400 text-xs mt-1">Choose a route from the left panel to view your stop sequence</p>
              </div>
            </div>
          ) : (
            <>
              {/* Manifest meta bar */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="text-slate-800 font-semibold text-sm">Stop Sequence</h2>
                  <p className="text-slate-400 text-xs mt-0.5">
                    {completedCount}/{stops.length} completed
                    {activeManifest.totalDistance != null && ` · ${parseFloat(String(activeManifest.totalDistance).replace(/[^0-9.]/g, ''))} km`}
                    {isAdmin && activeManifest.driverId && (
                      <span className="ml-2 font-mono text-teal-600">· {activeManifest.driverId}</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusPill status={manifestVariant(activeManifest.status)} label={activeManifest.status} />
                  {!isAdmin && (activeManifest.status === 'DISPATCHED' || activeManifest.status === 'GENERATED') && (
                    <button onClick={handleStartTrip} disabled={startingTrip}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition disabled:opacity-60">
                      {startingTrip ? <SpinIcon /> : (
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
                        </svg>
                      )}
                      {startingTrip ? 'Starting…' : 'Start Trip'}
                    </button>
                  )}
                </div>
              </div>

              {/* Progress bar */}
              {stops.length > 0 && (
                <div className="px-6 py-3 border-b border-slate-100 bg-slate-50/60">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                    <span className="font-medium">Route progress</span>
                    <span className="font-semibold text-slate-600">{completedCount}/{stops.length} · {Math.round((completedCount / stops.length) * 100)}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div className={`h-2 rounded-full transition-all duration-700 ${completedCount === stops.length && stops.length > 0 ? 'bg-emerald-500' : 'bg-teal-500'}`}
                      style={{ width: `${stops.length > 0 ? (completedCount / stops.length) * 100 : 0}%` }} />
                  </div>
                </div>
              )}

              {stops.length === 0 ? (
                <p className="text-center text-slate-400 text-sm py-14">No stops assigned to this manifest.</p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[60vh] overflow-y-auto">
                  {stops.map((stop: any) => {
                    const isDone      = stop.status?.toUpperCase() === 'COMPLETED'
                    const isProgress  = stop.status?.toUpperCase() === 'IN_PROGRESS'
                    const tripStarted = ['STARTED', 'IN_TRANSIT'].includes(activeManifest?.status?.toUpperCase() ?? '')

                    return (
                      <div key={stop.fulfillmentId}
                        className={`px-6 py-5 transition-colors ${isDone ? 'bg-emerald-50/40' : isProgress ? 'bg-teal-50/40' : 'hover:bg-slate-50/60'}`}>
                        <div className="flex items-start gap-4">
                          {/* Sequence bubble */}
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 mt-0.5
                            ${isDone ? 'bg-emerald-500 text-white' : isProgress ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                            {isDone ? <CheckIcon /> : <span>{stop.sequence}</span>}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <p className="font-mono text-xs font-bold text-slate-800 break-all">{stop.fulfillmentId}</p>
                              <StatusPill status={stopVariant(stop.status)} label={(stop.status ?? 'PENDING').replace('_', ' ')} />
                            </div>

                            {/* Delivery address — fetched from the fulfillment record so drivers
                                see a human-readable address above the coordinates. Falls back to
                                any address field the stop itself may carry. */}
                            {(() => {
                              const addr =
                                addressMap[stop.fulfillmentId] ??
                                stop.address ??
                                stop.deliveryAddress ??
                                stop.customerAddress ??
                                stop.streetAddress ??
                                (stop.location?.address && stop.location.address !== '' ? stop.location.address : null)
                              return addr ? (
                                <div className="flex items-start gap-1.5 mb-1.5">
                                  <svg className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                                  </svg>
                                  <p className="text-slate-700 text-xs font-medium leading-snug">{addr}</p>
                                </div>
                              ) : null
                            })()}

                            <div className="flex gap-4 text-xs text-slate-400 flex-wrap">
                              {stop.latitude && stop.longitude && (
                                <span className="flex items-center gap-1">
                                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" /></svg>
                                  {Number(stop.latitude).toFixed(4)}, {Number(stop.longitude).toFixed(4)}
                                </span>
                              )}
                              {stop.estimatedArrivalTime && <span>ETA: {stop.estimatedArrivalTime}</span>}
                              {stop.actualArrivalTime && <span className="text-emerald-600 font-medium">Arrived: {stop.actualArrivalTime}</span>}
                              {stop.handlingInstructions && <span className="text-amber-600 italic">{stop.handlingInstructions}</span>}
                            </div>

                            {/* Driver action area */}
                            {!isAdmin && !isDone && (
                              <div className="mt-3 space-y-2">
                                {!tripStarted && (
                                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs">
                                    <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /></svg>
                                    Tap <strong className="mx-1">Start Trip</strong> before capturing POD or marking stops complete.
                                  </div>
                                )}

                                <div className="flex gap-2 flex-wrap">
                                  {!podDone[stop.fulfillmentId] ? (
                                    <button onClick={() => { if (tripStarted) setPodStop(stop) }} disabled={!tripStarted}
                                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition
                                        ${tripStarted ? 'bg-teal-600 hover:bg-teal-700 text-white' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}>
                                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                                      </svg>
                                      Capture POD
                                    </button>
                                  ) : (
                                    <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-emerald-700 text-xs font-medium bg-emerald-50 border border-emerald-200">
                                      <CheckIcon /> POD Submitted
                                    </span>
                                  )}

                                  <button onClick={() => handleCompleteStop(stop.fulfillmentId)}
                                    disabled={completing === stop.fulfillmentId || !tripStarted}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition
                                      ${tripStarted ? 'bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}>
                                    {completing === stop.fulfillmentId ? <SpinIcon /> : <CheckIcon />}
                                    {completing === stop.fulfillmentId ? 'Completing…' : 'Mark Complete'}
                                  </button>

                                  <button onClick={() => { if (tripStarted) setExceptionStop(stop) }} disabled={!tripStarted}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition border
                                      ${tripStarted ? 'bg-red-50 hover:bg-red-100 text-red-600 border-red-200' : 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'}`}>
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                                    </svg>
                                    Exception
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
