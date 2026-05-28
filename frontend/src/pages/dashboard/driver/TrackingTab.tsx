import { useState } from 'react'
import { driverService } from '../../../api/services/driverService'
import { EVENT_TYPES, eventTypeColor, SpinIcon, CheckIcon, fieldCls } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

export default function TrackingTab({ manifests, driverId }: { manifests: any[]; driverId: string }) {
  const allStops = manifests
    .filter(m => !['COMPLETED', 'CANCELLED'].includes(m.status?.toUpperCase() ?? ''))
    .flatMap(m => (m.stops ?? []).map((s: any) => ({ ...s, manifestId: m.manifestId })))

  const [form, setForm] = useState({
    fulfillmentId: allStops[0]?.fulfillmentId ?? '',
    eventType: 'OUT_FOR_DELIVERY',
    notes: '',
    lat: '',
    lon: '',
  })
  const [recordSaving, setRecordSaving] = useState(false)
  const [recordOk,     setRecordOk]     = useState('')
  const [recordErr,    setRecordErr]    = useState('')

  const [historyId,      setHistoryId]      = useState(allStops[0]?.fulfillmentId ?? '')
  const [historyLoading, setHistoryLoading] = useState(false)
  const [history,        setHistory]        = useState<any[]>([])
  const [historyErr,     setHistoryErr]     = useState('')

  const submitEvent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!form.fulfillmentId.trim()) { setRecordErr('Fulfillment ID is required'); return }
    setRecordSaving(true); setRecordErr(''); setRecordOk('')
    try {
      const body: Record<string, any> = { driverId, notes: form.notes || undefined }
      if (form.lat && form.lon) body.location = { latitude: Number(form.lat), longitude: Number(form.lon) }
      await driverService.recordEvent(form.fulfillmentId.trim(), form.eventType, body)
      setRecordOk(`Event "${form.eventType}" recorded for ${form.fulfillmentId}.`)
      setForm(f => ({ ...f, notes: '', lat: '', lon: '' }))
    } catch (ex: unknown) {
      setRecordErr(getErrorMessage(ex))
    } finally { setRecordSaving(false) }
  }

  const loadHistory = async () => {
    if (!historyId.trim()) return
    setHistoryLoading(true); setHistoryErr(''); setHistory([])
    try {
      const res = await driverService.getEventHistory(historyId.trim())
      setHistory(Array.isArray(res.data) ? res.data : [])
    } catch (ex: unknown) {
      setHistoryErr(getErrorMessage(ex))
    } finally { setHistoryLoading(false) }
  }

  return (
    <div className="space-y-6">
      {/* Record Event card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
            </svg>
          </div>
          <div>
            <h3 className="text-slate-800 font-semibold text-sm">Record Tracking Event</h3>
            <p className="text-slate-400 text-xs">Log a delivery milestone for a fulfillment stop</p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {recordOk && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
              <CheckIcon /> {recordOk}
            </div>
          )}
          <ErrorBanner message={recordErr} onDismiss={() => setRecordErr('')} />

          <form onSubmit={submitEvent} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-500 text-xs font-medium block mb-1.5">
                  Fulfillment ID <span className="text-red-500">*</span>
                </label>
                {allStops.length > 0 ? (
                  <select value={form.fulfillmentId} onChange={e => setForm(f => ({ ...f, fulfillmentId: e.target.value }))} className={`${fieldCls} cursor-pointer`}>
                    <option value="">— Select stop —</option>
                    {allStops.map(s => <option key={s.fulfillmentId} value={s.fulfillmentId}>{s.fulfillmentId}{s.status ? ` (${s.status})` : ''}</option>)}
                  </select>
                ) : (
                  <input value={form.fulfillmentId} onChange={e => setForm(f => ({ ...f, fulfillmentId: e.target.value }))} placeholder="FUL-001" className={fieldCls} />
                )}
              </div>
              <div>
                <label className="text-slate-500 text-xs font-medium block mb-1.5">Event Type <span className="text-red-500">*</span></label>
                <select value={form.eventType} onChange={e => setForm(f => ({ ...f, eventType: e.target.value }))} className={`${fieldCls} cursor-pointer`}>
                  {EVENT_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="text-slate-500 text-xs font-medium block mb-1.5">Notes</label>
              <input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Additional context (e.g. left with neighbour)…" className={fieldCls} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-500 text-xs font-medium block mb-1.5">Latitude <span className="text-slate-300">(opt.)</span></label>
                <input type="number" step="any" value={form.lat} onChange={e => setForm(f => ({ ...f, lat: e.target.value }))} placeholder="13.0827" className={fieldCls} />
              </div>
              <div>
                <label className="text-slate-500 text-xs font-medium block mb-1.5">Longitude <span className="text-slate-300">(opt.)</span></label>
                <input type="number" step="any" value={form.lon} onChange={e => setForm(f => ({ ...f, lon: e.target.value }))} placeholder="80.2707" className={fieldCls} />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={recordSaving}
                className="flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition disabled:opacity-60">
                {recordSaving ? <SpinIcon /> : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" /></svg>
                )}
                {recordSaving ? 'Recording…' : 'Record Event'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Event History card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h3 className="text-slate-800 font-semibold text-sm">Event History</h3>
            <p className="text-slate-400 text-xs">Full tracking timeline for a fulfillment</p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex gap-3">
            {allStops.length > 0 ? (
              <select value={historyId} onChange={e => setHistoryId(e.target.value)} className={`flex-1 ${fieldCls} cursor-pointer`}>
                <option value="">— Select fulfillment —</option>
                {allStops.map(s => <option key={s.fulfillmentId} value={s.fulfillmentId}>{s.fulfillmentId}</option>)}
              </select>
            ) : (
              <input value={historyId} onChange={e => setHistoryId(e.target.value)} placeholder="FUL-001" className={`flex-1 ${fieldCls}`} />
            )}
            <button onClick={loadHistory} disabled={!historyId.trim() || historyLoading}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition disabled:opacity-50">
              {historyLoading ? <SpinIcon /> : (
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
              )}
              Load
            </button>
          </div>

          {historyErr && <ErrorBanner message={historyErr} onDismiss={() => setHistoryErr('')} />}

          {history.length === 0 && !historyLoading && !historyErr && (
            <div className="py-10 text-center">
              <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center mx-auto mb-3">
                <svg className="w-5 h-5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <p className="text-slate-400 text-sm">Select a fulfillment and click Load to see the timeline.</p>
            </div>
          )}

          {history.length > 0 && (
            <div className="relative pl-5">
              {/* Vertical connector */}
              <div className="absolute left-2 top-3 bottom-3 w-0.5 bg-gradient-to-b from-teal-200 via-slate-200 to-transparent rounded-full" />
              <div className="space-y-4">
                {history.map((ev: any, idx) => (
                  <div key={idx} className="flex items-start gap-4 relative">
                    {/* Timeline dot */}
                    <div className="w-4 h-4 rounded-full bg-white border-2 border-teal-500 shrink-0 z-10 mt-2 -ml-2 shadow-sm" />
                    <div className="flex-1 bg-slate-50 rounded-lg border border-slate-100 px-4 py-3">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold uppercase ${eventTypeColor(ev.eventType ?? ev.type ?? '')}`}>
                          {(ev.eventType ?? ev.type ?? 'UNKNOWN').replace(/_/g, ' ')}
                        </span>
                        <span className="text-slate-400 text-xs">
                          {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : ev.occurredAt ? new Date(ev.occurredAt).toLocaleString() : '—'}
                        </span>
                      </div>
                      {ev.notes && <p className="text-slate-600 text-xs mt-1">{ev.notes}</p>}
                      {ev.location?.latitude != null && (
                        <p className="text-slate-400 text-[10px] mt-1 font-mono">
                          {Number(ev.location.latitude).toFixed(4)}, {Number(ev.location.longitude).toFixed(4)}
                          {ev.location.address ? ` · ${ev.location.address}` : ''}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
