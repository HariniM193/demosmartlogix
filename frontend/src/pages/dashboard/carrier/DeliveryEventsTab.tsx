import { useState, useRef } from 'react'
import StatusPill from '../../../components/StatusPill'
import { driverService } from '../../../api/services/driverService'
import { pricingService } from '../../../api/services/pricingService'
import { inp, lbl, BOOKING_STATUSES, bookingStatusVariant, ModalShell } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

const EVENT_TYPES = ['PICKUP','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERY_ATTEMPT','DELIVERED','FAILED_ATTEMPT','EXCEPTION','RETURNED']

function EventRecordModal({ fulfillmentId, onClose, onSaved }: {
  fulfillmentId: string; onClose: () => void; onSaved: () => void
}) {
  const [eventType, setEventType] = useState('IN_TRANSIT')
  const [address,   setAddress]   = useState('')
  const [lat,       setLat]       = useState('')
  const [lon,       setLon]       = useState('')
  const [notes,     setNotes]     = useState('')
  const [saving,    setSaving]    = useState(false)
  const [err,       setErr]       = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setErr('')
    try {
      const body: Record<string, any> = {}
      if (address)        body.location = { address }
      if (lat && lon)     body.location = { ...(body.location ?? {}), latitude: Number(lat), longitude: Number(lon) }
      if (notes.trim())   body.notes = notes.trim()
      await driverService.recordEvent(fulfillmentId, eventType, body)
      onSaved()
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex))
    } finally { setSaving(false) }
  }

  return (
    <ModalShell
      title="Record Delivery Event"
      sub={`Fulfilment: ${fulfillmentId}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={err} onDismiss={() => setErr('')} />
        <div>
          <label className={lbl}>Event Type <span className="text-red-400">*</span></label>
          <select value={eventType} onChange={e => setEventType(e.target.value)} className={inp}>
            {EVENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className={lbl}>Location Address <span className="text-slate-400 font-normal">(optional)</span></label>
          <input value={address} onChange={e => setAddress(e.target.value)}
            placeholder="12, Anna Salai, Chennai" className={inp} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={lbl}>Latitude <span className="text-slate-400 font-normal">(optional)</span></label>
            <input type="number" step="any" value={lat} onChange={e => setLat(e.target.value)}
              placeholder="13.0478" className={inp} />
          </div>
          <div>
            <label className={lbl}>Longitude <span className="text-slate-400 font-normal">(optional)</span></label>
            <input type="number" step="any" value={lon} onChange={e => setLon(e.target.value)}
              placeholder="80.2536" className={inp} />
          </div>
        </div>
        <div>
          <label className={lbl}>Notes <span className="text-slate-400 font-normal">(optional)</span></label>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
            placeholder="Customer not available, left with neighbour…" className={inp} />
        </div>
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-violet-700 hover:bg-violet-800 text-white rounded-lg transition disabled:opacity-50">
            {saving ? 'Recording…' : 'Record Event'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

export default function DeliveryEventsTab({ bookings, onRefresh }: { bookings: any[]; onRefresh: () => void }) {
  const [statusEdits,   setStatusEdits]   = useState<Record<string, string>>({})
  const [savingId,      setSavingId]      = useState<string | null>(null)
  const [saveErr,       setSaveErr]       = useState<Record<string, string>>({})
  const [eventModal,    setEventModal]    = useState<string | null>(null)
  const [search,        setSearch]        = useState('')
  const [statusFilter,  setStatusFilter]  = useState('ALL')
  const [historyFid,    setHistoryFid]    = useState<string | null>(null)
  const [history,       setHistory]       = useState<any[]>([])
  const [historyLoad,   setHistoryLoad]   = useState(false)

  const saveStatus = async (bookingId: string, newStatus: string) => {
    setSavingId(bookingId)
    setSaveErr(p => ({ ...p, [bookingId]: '' }))
    try {
      await pricingService.updateBookingStatus(bookingId, newStatus)
      setStatusEdits(p => { const n = { ...p }; delete n[bookingId]; return n })
      onRefresh()
    } catch (ex: unknown) {
      setSaveErr(p => ({ ...p, [bookingId]: getErrorMessage(ex) }))
    } finally { setSavingId(null) }
  }

  const loadHistory = async (fid: string) => {
    if (historyFid === fid) { setHistoryFid(null); setHistory([]); return }
    setHistoryFid(fid); setHistoryLoad(true)
    try {
      const res = await driverService.getEventHistory(fid)
      setHistory(res.data ?? [])
    } catch { setHistory([]) }
    finally { setHistoryLoad(false) }
  }

  const eventTypeColor = (t: string) => {
    const u = (t ?? '').toUpperCase()
    if (u.includes('DELIVER') || u.includes('COMPLET')) return 'bg-emerald-100 text-emerald-700'
    if (u.includes('FAIL') || u.includes('EXCEPTION'))  return 'bg-red-100 text-red-700'
    if (u.includes('PICKUP') || u.includes('TRANSIT'))  return 'bg-blue-100 text-blue-700'
    return 'bg-slate-100 text-slate-600'
  }

  const activeBookings = bookings.filter(b =>
    !['COMPLETED', 'DELIVERED', 'CANCELLED'].includes((b.status ?? '').toUpperCase())
  )

  const filteredBookings = bookings.filter(b => {
    const matchStatus = statusFilter === 'ALL' || (b.status ?? '').toUpperCase() === statusFilter
    const q = search.trim().toLowerCase()
    const matchSearch = !q ||
      (b.fulfillmentId ?? '').toLowerCase().includes(q) ||
      (b.carrierId     ?? '').toLowerCase().includes(q) ||
      (b.status        ?? '').toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  const bookingStatusOptions = ['ALL', ...new Set(bookings.map(b => (b.status ?? 'UNKNOWN').toUpperCase()))]

  return (
    <div className="space-y-6">
      {eventModal && (
        <EventRecordModal
          fulfillmentId={eventModal}
          onClose={() => setEventModal(null)}
          onSaved={() => { setEventModal(null); if (historyFid) loadHistory(historyFid) }}
        />
      )}

      {/* Summary banner */}
      <div className="bg-violet-50 border border-violet-200 rounded-xl px-5 py-4 flex items-start gap-3">
        <svg className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <div>
          <p className="text-violet-800 text-sm font-semibold">
            {activeBookings.length} active booking{activeBookings.length !== 1 ? 's' : ''} awaiting updates
          </p>
          <p className="text-violet-600 text-xs mt-0.5">
            Use the status dropdown to update each booking, then click Save. Use "Record Event" to add a granular tracking event.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-violet-500 bg-white text-slate-600">
          {bookingStatusOptions.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="relative">
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by ID or carrier…"
            className="pl-7 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 w-52" />
        </div>
        <span className="text-slate-400 text-xs ml-auto">{filteredBookings.length} booking{filteredBookings.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Bookings list */}
      {filteredBookings.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm">
          No bookings match your filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map(b => {
            const bid        = String(b.carrierBookingId ?? b.id ?? b.fulfillmentId)
            const savedStatus = (b.status ?? 'CONFIRMED').toUpperCase()
            const editedStatus = statusEdits[bid] ?? savedStatus
            const isDirty    = editedStatus !== savedStatus
            const isSaving   = savingId === bid
            const err        = saveErr[bid]
            const isExpanded = historyFid === b.fulfillmentId

            return (
              <div key={bid} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                {/* Booking row */}
                <div className="px-5 py-4 flex items-center gap-4 flex-wrap">
                  {/* IDs */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-bold text-violet-700">{b.fulfillmentId}</span>
                      <StatusPill status={bookingStatusVariant(savedStatus)} label={savedStatus} />
                      {b.externalRef && (
                        <span className="font-mono text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                          AWB: {b.externalRef}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Carrier: <span className="text-slate-600 font-medium">{b.carrierId ?? '—'}</span>
                      {b.feeAmount != null && ` · Fee: ${b.currency ?? ''} ${Number(b.feeAmount).toFixed(2)}`}
                      {b.bookedAt && ` · Booked: ${new Date(b.bookedAt).toLocaleDateString()}`}
                    </p>
                  </div>

                  {/* Status update controls */}
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={editedStatus}
                      onChange={e => setStatusEdits(p => ({ ...p, [bid]: e.target.value }))}
                      className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-1 focus:ring-violet-500">
                      {BOOKING_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {isDirty ? (
                      <button onClick={() => saveStatus(bid, editedStatus)} disabled={isSaving}
                        className="text-xs px-3 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white font-semibold disabled:opacity-50 transition">
                        {isSaving ? 'Saving…' : 'Save'}
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-300 hidden sm:inline">← change to save</span>
                    )}
                  </div>

                  {/* Record event + history toggle */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => setEventModal(b.fulfillmentId)}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-violet-200 text-violet-700 bg-violet-50 hover:bg-violet-100 transition font-medium">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                      Record Event
                    </button>
                    <button onClick={() => loadHistory(b.fulfillmentId)}
                      className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition">
                      <svg className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                      History
                    </button>
                  </div>
                </div>

                {err && <p className="px-5 pb-3 text-xs text-red-500">{err}</p>}

                {/* Event history expansion */}
                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50 px-5 py-4">
                    {historyLoad ? (
                      <div className="flex items-center gap-2 text-slate-400 text-xs">
                        <div className="w-3.5 h-3.5 border-2 border-slate-300 border-t-violet-500 rounded-full animate-spin" />
                        Loading events…
                      </div>
                    ) : history.length === 0 ? (
                      <p className="text-slate-400 text-xs">No events recorded yet for this fulfilment.</p>
                    ) : (
                      <div className="space-y-2">
                        {history.map((ev, idx) => (
                          <div key={ev.eventId ?? idx} className="flex items-start gap-2.5">
                            <span className={`mt-0.5 px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${eventTypeColor(ev.eventType)}`}>
                              {ev.eventType ?? '—'}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-slate-500">
                                {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : '—'}
                                {ev.location?.address && ` · ${ev.location.address}`}
                              </p>
                              {ev.notes && <p className="text-xs text-slate-400 italic mt-0.5">{ev.notes}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
