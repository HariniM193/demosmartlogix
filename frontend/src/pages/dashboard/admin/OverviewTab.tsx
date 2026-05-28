import { useState, useEffect } from 'react'
import { authService } from '../../../api/services/authService'
import { managerService } from '../../../api/services/managerService'
import { pricingService } from '../../../api/services/pricingService'
import { notificationService } from '../../../api/services/notificationService'
import { ROLE_ALLOWED, ROLE_HOME } from '../../../utils/roleRoutes'
import { KpiCard, SectionHeader, roleBadge } from './shared'

export default function OverviewTab({ onTabChange }: { onTabChange: (t: string) => void }) {
  const [stats, setStats] = useState({
    users: 0, roles: 0, zones: 0, merchants: 0, pricingRules: 0, notifications: 0,
  })
  const [loading, setLoading] = useState(true)
  const [notifications, setNotifications] = useState<any[]>([])
  const [recentUsers, setRecentUsers] = useState<any[]>([])

  useEffect(() => {
    Promise.allSettled([
      authService.getAllUsers(),
      authService.getAllRoles(),
      managerService.getAllZones(),
      managerService.getAllMerchants(),
      pricingService.getAllRules(),
      notificationService.getAll(),
    ]).then(([u, r, z, m, p, n]) => {
      setStats({
        users:         u.status === 'fulfilled' ? (u.value.data ?? []).length : 0,
        roles:         r.status === 'fulfilled' ? (r.value.data ?? []).length : 0,
        zones:         z.status === 'fulfilled' ? (z.value.data ?? []).length : 0,
        merchants:     m.status === 'fulfilled' ? (m.value.data ?? []).length : 0,
        pricingRules:  p.status === 'fulfilled' ? (p.value.data ?? []).length : 0,
        notifications: n.status === 'fulfilled' ? (n.value.data ?? []).length : 0,
      })
      if (u.status === 'fulfilled') {
        setRecentUsers(((u.value.data ?? []) as any[]).slice(0, 5))
      }
      if (n.status === 'fulfilled') {
        setNotifications(((n.value.data ?? []) as any[]).slice(0, 4))
      }
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex justify-center py-16"><div className="w-6 h-6 border-2 border-slate-300 border-t-indigo-500 rounded-full animate-spin" /></div>

  const modules = [
    { label: 'Users Registered',   value: stats.users,         color: 'text-indigo-600',  icon: 'M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z', sub: 'Across all roles' },
    { label: 'Roles Defined',       value: stats.roles,         color: 'text-violet-600',  icon: 'M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28z M15 12a3 3 0 11-6 0 3 3 0 016 0z', sub: 'RBAC roles' },
    { label: 'Service Zones',       value: stats.zones,         color: 'text-blue-600',    icon: 'M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z', sub: 'Delivery coverage areas' },
    { label: 'Merchants',           value: stats.merchants,     color: 'text-rose-600',    icon: 'M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z', sub: 'Registered in platform' },
    { label: 'Pricing Rules',       value: stats.pricingRules,  color: 'text-amber-600',   icon: 'M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z', sub: 'Active billing rules' },
    { label: 'Notifications Sent',  value: stats.notifications, color: 'text-emerald-600', icon: 'M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0', sub: 'System events logged' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {modules.map(m => (
          <KpiCard key={m.label} label={m.label} value={m.value} sub={m.sub} color={m.color} icon={m.icon} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent users */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-slate-800 font-semibold text-sm">Recent Users</h3>
              <p className="text-slate-400 text-xs mt-0.5">Latest registered accounts</p>
            </div>
            <button onClick={() => onTabChange('users')}
              className="text-indigo-600 text-xs font-semibold hover:text-indigo-700 transition">
              Manage →
            </button>
          </div>
          {recentUsers.length === 0 ? (
            <p className="text-center text-slate-400 text-sm py-8">No users loaded</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentUsers.map((u: any) => {
                const uname = u.username ?? u.name ?? '—'
                const role  = u.role ?? '—'
                return (
                  <div key={u.id ?? uname} className="px-6 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
                        <span className="text-indigo-700 text-xs font-bold">{uname.slice(0,2).toUpperCase()}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-slate-800 text-sm font-semibold truncate">{uname}</p>
                        <p className="text-slate-400 text-xs font-mono">{u.id ?? '—'}</p>
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-lg text-xs font-mono font-semibold shrink-0 ${roleBadge(role)}`}>{role}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Recent notifications */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-slate-800 font-semibold text-sm">Recent Notifications</h3>
              <p className="text-slate-400 text-xs mt-0.5">Latest system events</p>
            </div>
            <button onClick={() => onTabChange('integrations')}
              className="text-indigo-600 text-xs font-semibold hover:text-indigo-700 transition">
              View All →
            </button>
          </div>
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center py-8 gap-2 text-center px-6">
              <svg className="w-8 h-8 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
              <p className="text-slate-400 text-sm">No notifications yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((n: any) => (
                <div key={n.id} className="px-6 py-3 flex items-start gap-3">
                  <span className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${n.read ? 'bg-slate-300' : 'bg-blue-500'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-700 text-xs font-semibold truncate">{(n.type ?? 'EVENT').replace(/_/g, ' ')}</p>
                    <p className="text-slate-400 text-xs mt-0.5 truncate">{n.message ?? '—'}</p>
                  </div>
                  <p className="text-slate-400 text-[10px] shrink-0 font-mono">
                    {n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Role → route map */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <SectionHeader title="Role Access Map" sub="Which dashboards each role can reach — read-only reference" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                {['Role', 'Default Landing', 'Accessible Dashboards'].map(h => (
                  <th key={h} className="px-6 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.entries(ROLE_ALLOWED).map(([role, routes]) => (
                <tr key={role} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-3">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold ${roleBadge(role)}`}>{role}</span>
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-slate-500">{ROLE_HOME[role] ?? '—'}</td>
                  <td className="px-6 py-3">
                    {routes === null ? (
                      <span className="text-emerald-600 text-xs font-semibold">All dashboards (unrestricted)</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {routes.map(r => (
                          <span key={r} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs font-mono border border-blue-100">{r}</span>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
