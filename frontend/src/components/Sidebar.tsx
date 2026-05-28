import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { allowedRoutesForRole } from '../utils/roleRoutes'
import { ALL_NAV, ROLE_CHIP_COLOR } from './sidebar/navItems'
import NotificationBell from './sidebar/NotificationBell'

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const role    = user?.role?.toUpperCase()
  const allowed = allowedRoutesForRole(role)
  const isAdmin = role === 'ADMIN'

  const visibleNav = ALL_NAV.filter(item => {
    if (item.adminOnly && !isAdmin) return false
    if (allowed === null) return true
    return allowed.includes(item.to)
  })

  const initials = user?.name
    ? user.name.split(' ').map((p: string) => p[0]).slice(0, 2).join('').toUpperCase()
    : 'U'

  const chipStyle = ROLE_CHIP_COLOR[role ?? ''] ?? 'bg-slate-600/25 text-slate-300 border-slate-500/40'

  return (
    <aside className="w-64 h-screen bg-slate-950 flex flex-col shrink-0 border-r border-slate-800 sticky top-0 overflow-y-auto font-sans text-slate-300 select-none">
      {/* System Identity Branding */}
      <div className="px-5 pt-6 pb-5 border-b border-slate-900 bg-slate-950/40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center shadow-md shadow-orange-950/20 shrink-0 text-white font-black text-lg tracking-tighter">
            SL
          </div>
          <div>
            <p className="text-white font-black text-md leading-none tracking-tight">Smart<span className="text-orange-500">Logix</span></p>
            <p className="text-slate-500 text-[10px] mt-1 font-bold uppercase tracking-wider">Enterprise Hub</p>
          </div>
        </div>
      </div>

      {/* Navigation Streams */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto scrollbar-thin">
        <p className="px-3 mb-2.5 text-slate-600 text-[10px] font-bold uppercase tracking-widest">Control Panels</p>
        {visibleNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `group flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-150 border-l-2 ${
                isActive
                  ? 'bg-purple-950/40 text-white border-purple-500 pl-[12px]'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200 border-transparent'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className={`transition-colors ${isActive ? 'text-purple-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                  {item.icon}
                </span>
                <span className="leading-none mt-0.5">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Corporate User Footprint Section */}
      <div className="px-4 py-4 border-t border-slate-900 bg-slate-950/60 backdrop-blur-md">
        <div className="flex items-center gap-3 mb-4 px-1">
          <div className="w-9 h-9 rounded-xl bg-purple-900 border border-purple-700/50 flex items-center justify-center text-white text-xs font-black shrink-0 shadow-inner">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-white text-xs font-bold truncate leading-none">
              {user?.name ?? 'Operator'}
            </p>
            <span className={`inline-block mt-1.5 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${chipStyle}`}>
              {user?.role ?? 'VIEWER'}
            </span>
          </div>
          {role && <NotificationBell role={role} />}
        </div>

        <button
          onClick={() => { logout(); navigate('/login') }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 hover:border-slate-700 text-[11px] font-bold uppercase tracking-wider transition-all"
        >
          <svg className="w-3.5 h-3.5 shrink-0 text-slate-500 group-hover:text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
          </svg>
          Disconnect
        </button>
      </div>
    </aside>
  )
}
