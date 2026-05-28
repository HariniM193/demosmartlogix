import { useState } from 'react'
import { pricingService } from '../../../api/services/pricingService'
import { fmt, bookingStatusColor } from './shared'

const BOOKING_STATUSES = ['PENDING', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CANCELLED']

export default function BookingsTab({ bookings, onRefresh }: { bookings: any[]; onRefresh: () => void }) {
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search,       setSearch]       = useState('')
  const [saving,       setSaving]       = useState<Record<string, boolean>>({})

  const filtered = bookings.filter(b => {
    const matchStatus = statusFilter === 'ALL' || b.status?.toUpperCase() === statusFilter
    const q = search.toLowerCase()
    const matchSearch = !q || String(b.carrierBookingId ?? b.bookingId).includes(q) || String(b.fulfillmentId ?? '').toLowerCase().includes(q) || String(b.carrierId ?? '').toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  const kpis = [
    { label: 'Total',      value: bookings.length,                                                                                          dot: 'bg-slate-500' },
    { label: 'In Transit', value: bookings.filter(b => b.status?.toUpperCase() === 'IN_TRANSIT').length,                                    dot: 'bg-blue-500' },
    { label: 'Completed',  value: bookings.filter(b => ['DELIVERED', 'COMPLETED'].includes(b.status?.toUpperCase())).length,                dot: 'bg-emerald-500' },
    { label: 'Pending',    value: bookings.filter(b => b.status?.toUpperCase() === 'PENDING').length,                                       dot: 'bg-amber-500' },
  ]

  const updateStatus = async (bookingId: string, status: string) => {
    setSaving(s => ({ ...s, [bookingId]: true }))
    try { await pricingService.updateBookingStatus(bookingId, status); onRefresh() } catch {}
    finally { setSaving(s => ({ ...s, [bookingId]: false })) }
  }

  const handleCSV = () => {
    const headers = ['Booking ID', 'Carrier ID', 'Fulfillment ID', 'External Ref', 'Status', 'Fee Amount', 'Currency', 'Booked At']
    const csvRows = filtered.map(b => [b.carrierBookingId ?? b.bookingId, b.carrierId, b.fulfillmentId, b.externalRef, b.status, b.feeAmount, b.currency, b.bookedAt ? new Date(b.bookedAt).toLocaleString() : ''])
    const csv  = [headers, ...csvRows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = `smartlogix_bookings_${new Date().toISOString().slice(0, 10)}.csv`
    a.click(); URL.revokeObjectURL(url)
  }

  const totalFees = filtered.reduce((a, b) => a + Number(b.feeAmount ?? 0), 0)

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map(k => (
          <div key={k.label} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <div className={`w-2 h-2 rounded-full ${k.dot} mb-1`} />
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{k.label}</p>
            <p className="text-2xl font-bold mt-1 text-slate-900">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-0">
            <h2 className="text-slate-800 font-semibold text-sm">Carrier Bookings</h2>
            <p className="text-slate-400 text-xs mt-0.5">{filtered.length} of {bookings.length} · Total fees: {fmt(totalFees)}</p>
          </div>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search ID, fulfillment…"
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 w-44" />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 focus:outline-none focus:ring-1 focus:ring-teal-500">
            {['ALL', ...BOOKING_STATUSES].map(s => <option key={s}>{s}</option>)}
          </select>
          <button onClick={handleCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>
            Export CSV
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2 text-center px-6">
            <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" /></svg>
            <p className="text-slate-500 text-sm font-medium">No bookings found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  {['Booking ID', 'Carrier ID', 'Fulfillment ID', 'External Ref', 'Fee Amount', 'Currency', 'Booked At', 'Status'].map(h => (
                    <th key={h} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((b: any) => (
                  <tr key={b.carrierBookingId ?? b.bookingId} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-xs text-teal-700 font-semibold">{b.carrierBookingId ?? b.bookingId}</td>
                    <td className="px-5 py-3.5 text-slate-600 text-xs font-mono">{b.carrierId ? `${b.carrierId.slice(0, 12)}…` : '—'}</td>
                    <td className="px-5 py-3.5 text-slate-600 text-xs">{b.fulfillmentId ?? '—'}</td>
                    <td className="px-5 py-3.5 text-slate-500 text-xs">{b.externalRef ?? '—'}</td>
                    <td className="px-5 py-3.5 text-slate-800 font-semibold">{fmt(b.feeAmount)}</td>
                    <td className="px-5 py-3.5 text-slate-500 text-xs">{b.currency ?? '—'}</td>
                    <td className="px-5 py-3.5 text-slate-400 text-xs whitespace-nowrap">
                      {b.bookedAt ? new Date(b.bookedAt).toLocaleString() : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      {saving[b.carrierBookingId ?? b.bookingId] ? (
                        <div className="w-4 h-4 rounded-full border-2 border-teal-300 border-t-teal-600 animate-spin" />
                      ) : (
                        <select value={b.status ?? ''} onChange={e => updateStatus(b.carrierBookingId ?? b.bookingId, e.target.value)}
                          className={`text-xs px-2 py-1 rounded-lg border font-medium focus:outline-none focus:ring-1 focus:ring-teal-500 ${bookingStatusColor(b.status ?? '')}`}>
                          {BOOKING_STATUSES.map(s => <option key={s}>{s}</option>)}
                        </select>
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
