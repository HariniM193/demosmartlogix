import { useState, useEffect, useCallback, useRef } from 'react'
import StatusPill from '../../../components/StatusPill'
import { notificationService } from '../../../api/services/notificationService'

function typeIcon(type: string = ''): string {
  if (type === 'CARRIER_BOOKED')      return '📦'
  if (type === 'MANIFEST_CREATED')    return '🗂️'
  if (type === 'MANIFEST_DISPATCHED') return '🚚'
  if (type === 'DELIVERY_FAILED')     return '⚠️'
  if (type === 'EXCEPTION_RAISED')    return '🚨'
  return '🔔'
}

function typeVariant(type: string = ''): string {
  const t = type.toUpperCase()
  if (t.includes('FAIL') || t.includes('EXCEPTION'))  return 'error'
  if (t.includes('DISPATCH') || t.includes('TRANSIT'))return 'info'
  if (t.includes('DELIVER') || t.includes('COMPLET')) return 'success'
  return 'pending'
}

export default function IntegrationsTab() {
  const [notifications,  setNotifications]  = useState<any[]>([])
  const [loadingNotifs,  setLoadingNotifs]  = useState(true)
  const [markingAll,     setMarkingAll]     = useState(false)
  const [notifFilter,    setNotifFilter]    = useState<'ALL'|'UNREAD'>('ALL')
  const [notifSearch,    setNotifSearch]    = useState('')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const loadNotifs = useCallback(async () => {
    setLoadingNotifs(true)
    try {
      const r = await notificationService.getAll()
      setNotifications(Array.isArray(r.data) ? r.data : [])
    } catch { setNotifications([]) }
    finally { setLoadingNotifs(false) }
  }, [])

  useEffect(() => { loadNotifs() }, [loadNotifs])

  const markRead = async (id: number | string) => {
    try {
      await notificationService.markRead(id)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    } catch {}
  }

  const markAll = async () => {
    setMarkingAll(true)
    try {
      await notificationService.markAllRead('ADMIN')
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    } catch {}
    finally { setMarkingAll(false) }
  }

  const unreadCount = notifications.filter(n => !n.read).length

  const q = notifSearch.trim().toLowerCase()
  const displayed = notifications.filter(n => {
    if (notifFilter === 'UNREAD' && n.read) return false
    if (q) return (n.message ?? '').toLowerCase().includes(q) || (n.type ?? '').toLowerCase().includes(q)
    return true
  })

  return (
    <div className="space-y-6">
      {/* Notification Center */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">Notification Center</h2>
            <p className="text-slate-400 text-xs mt-0.5">
              {notifications.length} event{notifications.length !== 1 ? 's' : ''} · {unreadCount} unread
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
              {(['ALL','UNREAD'] as const).map(f => (
                <button key={f} onClick={() => setNotifFilter(f)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                    notifFilter === f ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}>
                  {f === 'UNREAD' ? `Unread (${unreadCount})` : `All (${notifications.length})`}
                </button>
              ))}
            </div>
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none"
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input value={notifSearch}
                onChange={e => {
                  setNotifSearch(e.target.value)
                  if (debounceRef.current) clearTimeout(debounceRef.current)
                }}
                placeholder="Search events…"
                className="pl-7 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-400 w-40" />
            </div>
            {unreadCount > 0 && (
              <button onClick={markAll} disabled={markingAll}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium disabled:opacity-50 transition">
                {markingAll ? 'Marking…' : 'Mark All Read'}
              </button>
            )}
            <button onClick={loadNotifs}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs hover:bg-slate-50 transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        {loadingNotifs ? (
          <div className="flex justify-center py-10"><div className="w-5 h-5 border-2 border-slate-300 border-t-indigo-500 rounded-full animate-spin" /></div>
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center py-12 gap-3 text-center px-6">
            <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
            </svg>
            <p className="text-slate-500 text-sm font-medium">
              {notifFilter === 'UNREAD' ? 'All caught up — no unread notifications' : 'No notifications yet'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['', 'Type', 'Message', 'Target Role', 'Sent At', ''].map((h, i) => (
                    <th key={i} className="px-5 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayed.map((n: any) => (
                  <tr key={n.id} className={`hover:bg-slate-50 transition-colors ${n.read ? 'opacity-70' : ''}`}>
                    <td className="pl-5 pr-2 py-3">
                      <span className="text-base">{typeIcon(n.type)}</span>
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill status={typeVariant(n.type)} label={(n.type ?? 'EVENT').replace(/_/g, ' ')} />
                    </td>
                    <td className="px-3 py-3 text-slate-700 text-xs max-w-[260px] truncate" title={n.message ?? ''}>{n.message ?? '—'}</td>
                    <td className="px-3 py-3 text-slate-500 text-xs">{n.targetRole ?? n.role ?? '—'}</td>
                    <td className="px-3 py-3 text-slate-400 text-xs whitespace-nowrap font-mono">
                      {n.createdAt ? new Date(n.createdAt).toLocaleString() : '—'}
                    </td>
                    <td className="px-3 py-3">
                      {!n.read && (
                        <button onClick={() => markRead(n.id)}
                          className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 hover:bg-blue-100 hover:text-blue-700 transition whitespace-nowrap">
                          Mark read
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-6 py-2 bg-slate-50 border-t border-slate-100">
              <p className="text-slate-400 text-xs">{displayed.length} event{displayed.length !== 1 ? 's' : ''}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
