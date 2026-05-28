import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'

const ROLE_META: Record<string, { title: string; desc: string; color: string; icon: string }> = {
  MERCHANT: {
    title: 'Merchant Account',
    desc:  'Your orders are being processed and tracked by our logistics team. Contact your account manager for order status updates or escalations.',
    color: 'from-rose-500 to-rose-700',
    icon:  'M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z',
  },
  CUSTOMER: {
    title: 'Customer Account',
    desc:  'Welcome to SmartLogix. Your deliveries are being handled with care. Reach out to our support team for any shipment queries.',
    color: 'from-pink-500 to-pink-700',
    icon:  'M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z',
  },
  VIEWER: {
    title: 'Read-Only Viewer',
    desc:  'You have read-only access to the SmartLogix platform. Reports and KPI dashboards are available to your role. Contact an administrator to request expanded access.',
    color: 'from-violet-500 to-violet-700',
    icon:  'M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
  },
}

const PLATFORM_FEATURES = [
  { icon: 'M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12', label: 'Real-time Tracking', desc: 'Live shipment status across all routes' },
  { icon: 'M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z', label: 'Smart Dispatch', desc: 'AI-optimised manifest and route planning' },
  { icon: 'M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z', label: 'SLA Compliance', desc: 'KPI dashboards and delivery analytics' },
  { icon: 'M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z', label: 'Carrier Settlement', desc: 'Automated billing and reconciliation' },
]

export default function WelcomePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const role     = (user?.role ?? 'MERCHANT').toUpperCase()
  const meta     = ROLE_META[role] ?? ROLE_META.MERCHANT
  const initials = user?.name
    ? user.name.split(' ').map((p: string) => p[0]).join('').toUpperCase().slice(0, 2)
    : user?.username?.slice(0, 2).toUpperCase() ?? 'U'

  const handleLogout = () => { logout(); navigate('/login', { replace: true }) }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex flex-col">
      {/* Top bar */}
      <header className="bg-white border-b border-slate-200 shadow-sm px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center shadow-sm">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
            </svg>
          </div>
          <span className="font-bold text-slate-800 text-sm tracking-tight">SmartLogix</span>
          <span className="hidden sm:inline text-slate-300 text-xs">Enterprise Logistics Platform</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-sm">
            <span className="text-white text-xs font-bold leading-none">{initials}</span>
          </div>
          <div className="hidden sm:block text-right">
            <p className="text-slate-700 text-xs font-semibold leading-none">{user?.name ?? user?.username ?? 'User'}</p>
            <p className="text-slate-400 text-[10px] mt-0.5 font-mono">{user?.role ?? ''}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
            </svg>
          </button>
        </div>
      </header>

      {/* Hero section */}
      <div className="flex-1 flex flex-col items-center justify-start px-4 pt-16 pb-12">
        {/* Avatar + greeting */}
        <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${meta.color} flex items-center justify-center shadow-xl mb-6`}>
          <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.4}>
            <path strokeLinecap="round" strokeLinejoin="round" d={meta.icon} />
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-slate-800 mb-1">
          Welcome{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
        </h1>
        <p className="text-slate-500 text-sm mb-3">{meta.desc}</p>

        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r ${meta.color} text-white text-xs font-semibold shadow-sm mb-10`}>
          <span className="w-1.5 h-1.5 rounded-full bg-white/70" />
          {meta.title}
        </span>

        {/* Info card */}
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4">Your Account</p>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-500">Name</span>
              <span className="text-slate-800 font-medium">{user?.name ?? '—'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-500">Username</span>
              <span className="font-mono text-slate-700 text-xs">{user?.name ?? '—'}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-slate-500">Access Level</span>
              <span className={`px-2.5 py-0.5 rounded-full bg-gradient-to-r ${meta.color} text-white text-xs font-semibold`}>{role}</span>
            </div>
          </div>
        </div>

        {/* Platform features overview */}
        <div className="w-full max-w-2xl">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide text-center mb-4">Platform Capabilities</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {PLATFORM_FEATURES.map(f => (
              <div key={f.label} className="bg-white rounded-xl border border-slate-200 p-4 text-center shadow-sm">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center mx-auto mb-2">
                  <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={f.icon} />
                  </svg>
                </div>
                <p className="text-slate-700 text-xs font-semibold">{f.label}</p>
                <p className="text-slate-400 text-[10px] mt-0.5 leading-snug">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-10 text-slate-400 text-xs text-center">
          Need broader access? Contact your system administrator to update your role permissions.
        </p>
      </div>
    </div>
  )
}
