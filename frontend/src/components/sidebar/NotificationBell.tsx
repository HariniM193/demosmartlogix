import { useState, useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { notificationService } from '../../api/services/notificationService'

export default function NotificationBell({ role }: { role: string }) {
  const [notifications, setNotifications] = useState<any[]>([])
  const [open,          setOpen]          = useState(false)
  const [unread,        setUnread]        = useState(0)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const buttonRef  = useRef<HTMLButtonElement>(null)
  const [popupStyle, setPopupStyle] = useState<CSSProperties>({})

  const typeIcon = (type: string = '') => {
    if (type === 'CARRIER_BOOKED')      return '📦'
    if (type === 'MANIFEST_CREATED')    return '🗂️'
    if (type === 'MANIFEST_DISPATCHED') return '🚚'
    return '🔔'
  }

  const typeColor = (type: string = '') => {
    if (type === 'CARRIER_BOOKED')      return 'text-blue-400'
    if (type === 'MANIFEST_CREATED')    return 'text-purple-400'
    if (type === 'MANIFEST_DISPATCHED') return 'text-orange-400'
    return 'text-slate-300'
  }

  const fetchNotifs = async () => {
    try {
      const res = await notificationService.getUnread(role)
      const list = Array.isArray(res.data) ? res.data : []
      setNotifications(list)
      setUnread(list.length)
    } catch { /* silent */ }
  }

  useEffect(() => {
    fetchNotifs()
    const id = setInterval(fetchNotifs, 30_000)
    return () => clearInterval(id)
  }, [role])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleOpen = async () => {
    const next = !open
    setOpen(next)
    if (next) {
      /*
       * Position the popup OVER the sidebar, not beside it:
       *   - left: 4px   → panel starts near the sidebar's left edge (overlays sidebar)
       *   - bottom: gap above the bell button's top edge so it grows upward
       *
       * This keeps the popup entirely within the visible sidebar area and
       * never pushes into or behind the main content pane.
       */
      if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect()
        setPopupStyle({
          left:   4,
          bottom: window.innerHeight - rect.top + 8,
        })
      }
      try {
        const res = await notificationService.getAll(role)
        const list = Array.isArray(res.data) ? res.data : []
        setNotifications(list)
      } catch {}
    }
  }

  const markRead = async (id: number) => {
    try {
      await notificationService.markRead(id)
      setNotifications(n => n.map(x => x.id === id ? { ...x, read: true } : x))
      setUnread(u => Math.max(0, u - 1))
    } catch {}
  }

  const markAll = async () => {
    try {
      await notificationService.markAllRead(role)
      setNotifications(n => n.map(x => ({ ...x, read: true })))
      setUnread(0)
    } catch {}
  }

  return (
    <div ref={wrapperRef} className="relative">
      {/* Bell trigger */}
      <button
        ref={buttonRef}
        onClick={handleOpen}
        className={`relative w-9 h-9 rounded-xl flex items-center justify-center border transition-all duration-150 ${
          open
            ? 'bg-slate-800 border-slate-700 text-white'
            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
        }`}
        title="Notifications"
      >
        <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-4.5 px-1 rounded-full bg-orange-600 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-slate-950 leading-none">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/*
       * Popup — fixed so it escapes the sidebar's stacking context.
       * Grows upward from just above the bell; overlays the sidebar body.
       * No max-height / no overflow-y so every notification is visible at once.
       */}
      {open && (
        <div
          style={popupStyle}
          className="fixed w-60 bg-white border border-slate-200 rounded-xl shadow-2xl z-[9999] animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-slate-950 rounded-t-xl border-b border-slate-800">
            <div className="flex items-center gap-2">
              <p className="text-white text-xs font-bold uppercase tracking-wider">Alert Center</p>
              {unread > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-orange-600 text-white text-[10px] font-bold">
                  {unread} New
                </span>
              )}
            </div>
            {unread > 0 && (
              <button
                onClick={markAll}
                className="text-[10px] text-orange-400 hover:text-orange-300 font-bold tracking-wide uppercase transition"
              >
                Clear All
              </button>
            )}
          </div>

          {/* Body — no scroll, all items rendered */}
          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center bg-gray-50 rounded-b-xl">
              <p className="text-gray-400 text-xs font-medium">All routing schedules up to date.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 rounded-b-xl overflow-hidden">
              {notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => !n.read && markRead(n.id)}
                  className={`px-4 py-3 cursor-pointer transition-colors ${
                    n.read ? 'bg-gray-50/70 opacity-60' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="text-sm mt-0.5 shrink-0 leading-none">{typeIcon(n.type)}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5 mb-0.5">
                        <p className={`text-[10px] font-bold uppercase tracking-wider truncate ${typeColor(n.type)}`}>
                          {(n.type ?? 'EVENT').replace(/_/g, ' ')}
                        </p>
                        {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />}
                      </div>
                      <p className="text-gray-700 text-xs font-medium leading-snug">{n.message ?? '—'}</p>
                      <p className="text-gray-400 text-[9px] mt-1 font-mono">
                        {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
