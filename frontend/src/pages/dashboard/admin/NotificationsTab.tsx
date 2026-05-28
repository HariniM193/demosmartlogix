import { useState, useEffect, useCallback } from 'react'
import { notificationService } from '../../../api/services/notificationService'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

const TYPE_COLORS: Record<string, string> = {
  EVENT:   'bg-blue-100 text-blue-700 border border-blue-200',
  ALERT:   'bg-red-100 text-red-700 border border-red-200',
  INFO:    'bg-indigo-100 text-indigo-700 border border-indigo-200',
  WARNING: 'bg-amber-100 text-amber-700 border border-amber-200',
  SUCCESS: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
}

const ROLE_COLORS: Record<string, string> = {
  ADMIN:          'bg-violet-100 text-violet-700 border border-violet-200',
  SUPER_ADMIN:    'bg-purple-100 text-purple-700 border border-purple-200',
  MANAGER:        'bg-blue-100 text-blue-700 border border-blue-200',
  DRIVER:         'bg-teal-100 text-teal-700 border border-teal-200',
  FINANCE_OFFICER:'bg-amber-100 text-amber-700 border border-amber-200',
  GENERAL:        'bg-slate-100 text-slate-600 border border-slate-200',
}

function typeChip(type: string) {
  const cls = TYPE_COLORS[(type ?? '').toUpperCase()] ?? 'bg-slate-100 text-slate-600 border border-slate-200'
  return (
    <span className={`px-2 py-0.5 rounded-lg text-xs font-mono font-semibold ${cls}`}>
      {type ?? '—'}
    </span>
  )
}

function roleChip(role: string) {
  const cls = ROLE_COLORS[(role ?? '').toUpperCase()] ?? 'bg-slate-100 text-slate-600 border border-slate-200'
  return (
    <span className={`px-2 py-0.5 rounded-lg text-xs font-semibold ${cls}`}>
      {role ?? '—'}
    </span>
  )
}

export default function NotificationsTab() {
  const [notifications, setNotifications] = useState<any[]>([])
  const [loading, setLoading]             = useState(true)
  const [err, setErr]                     = useState('')

  // Filters
  const [filterRole, setFilterRole]   = useState('')
  const [search, setSearch]           = useState('')

  const load = useCallback(async () => {
    setLoading(true); setErr('')
    try {
      const res = await notificationService.getAll(filterRole.trim() || undefined)
      setNotifications(Array.isArray(res.data) ? res.data : [])
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex))
      setNotifications([])
    } finally { setLoading(false) }
  }, [filterRole])

  useEffect(() => { load() }, [load])

  // Auto-refresh every 15 seconds
  useEffect(() => {
    const id = setInterval(load, 15000)
    return () => clearInterval(id)
  }, [load])

  const q = search.trim().toLowerCase()
  const filtered = q
    ? notifications.filter(n =>
        (n.type       ?? '').toLowerCase().includes(q) ||
        (n.role       ?? '').toLowerCase().includes(q) ||
        (n.message    ?? '').toLowerCase().includes(q) ||
        (n.relatedId  ?? '').toLowerCase().includes(q))
    : notifications

  const unreadCount = filtered.filter(n => !n.read).length

  const handleMarkRead = async (id: number) => {
    try {
      await notificationService.markRead(id)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex))
    }
  }

  const handleMarkAllRead = async () => {
    if (!filterRole.trim()) return
    try {
      await notificationService.markAllRead(filterRole.trim().toUpperCase())
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    } catch (ex: unknown) {
      setErr(getErrorMessage(ex))
    }
  }

  return (
    <div className="space-y-5">
      {/* Filter bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-5 py-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Filters</p>
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Role</label>
            <input value={filterRole} onChange={e => setFilterRole(e.target.value)}
              placeholder="e.g. ADMIN"
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-400 w-36" />
          </div>
          <button onClick={load}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold transition">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            Apply
          </button>
          <button onClick={() => setFilterRole('')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 text-xs hover:bg-slate-50 transition">
            Reset
          </button>
          {filterRole.trim() && unreadCount > 0 && (
            <button onClick={handleMarkAllRead}
              className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-violet-200 text-violet-700 text-xs hover:bg-violet-50 transition">
              Mark all read ({unreadCount})
            </button>
          )}
        </div>
      </div>

      {/* Table card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
              System Notifications
            </h2>
            <p className="text-slate-400 text-xs mt-0.5">
              All app notifications ·{' '}
              {filtered.length} entr{filtered.length !== 1 ? 'ies' : 'y'}
              {unreadCount > 0 && <span className="ml-1 text-violet-600 font-semibold">{unreadCount} unread</span>}
              {search && ` matching "${search}"`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none"
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search notifications…"
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-400 w-48" />
            </div>
            <button onClick={load}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs hover:bg-slate-50 transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        <ErrorBanner message={err} onDismiss={() => setErr('')} />

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-5 h-5 border-2 border-slate-300 border-t-violet-600 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-14 gap-3 text-center px-6">
            <svg className="w-12 h-12 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
            </svg>
            <p className="text-slate-500 text-sm font-medium">No notifications found</p>
            <p className="text-slate-400 text-xs max-w-xs">
              {search ? `No entries match "${search}".` : 'No notifications yet. System events will appear here automatically.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['ID', 'Created At', 'Role', 'Type', 'Message', 'Related ID', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((n: any) => (
                  <tr key={n.id} className={`hover:bg-slate-50 transition-colors ${!n.read ? 'bg-violet-50/40' : ''}`}>
                    <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap">#{n.id}</td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {n.createdAt ? new Date(n.createdAt).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{roleChip(n.role)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{typeChip(n.type)}</td>
                    <td className="px-4 py-3 text-slate-600 max-w-[280px]">
                      <span className="truncate block" title={n.message}>{n.message ?? '—'}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-teal-700 whitespace-nowrap">
                      {n.relatedId ?? <span className="text-slate-300 italic">—</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {n.read ? (
                        <span className="px-2 py-0.5 rounded-lg text-xs bg-slate-100 text-slate-400 border border-slate-200">Read</span>
                      ) : (
                        <button onClick={() => handleMarkRead(n.id)}
                          className="px-2 py-0.5 rounded-lg text-xs bg-violet-100 text-violet-700 border border-violet-200 hover:bg-violet-200 transition font-semibold">
                          Unread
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
