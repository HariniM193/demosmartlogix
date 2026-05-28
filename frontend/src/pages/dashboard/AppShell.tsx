import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import Sidebar from '../../components/Sidebar'

interface PageMeta {
  title: string
  sub: string
  icon: string
  accent: string
}

const PAGE_META: Record<string, PageMeta> = {
  '/logistics':  { title: 'Logistics Manager Console',     sub: 'Zone & SLA Configuration · Carrier Contracts',          icon: 'M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c-.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z', accent: 'bg-purple-900 border-purple-800 text-purple-400' },
  '/dispatcher': { title: 'Dispatcher / Planner',          sub: 'Manifest Generation · Stop Sequencing · Exception Queue',  icon: 'M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z', accent: 'bg-indigo-900 border-indigo-800 text-indigo-400' },
  '/driver':     { title: 'Driver Mobile View',             sub: 'Active Manifest · Proof of Delivery Capture',             icon: 'M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18h3', accent: 'bg-emerald-900 border-emerald-800 text-emerald-400' },
  '/merchant':   { title: 'Order Management',               sub: 'Order Ingestion · Fulfillment Tracking · Merchant Accounts', icon: 'M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z', accent: 'bg-rose-900 border-rose-800 text-rose-400' },
  '/carrier':    { title: 'Carrier Portal',                 sub: 'Booking Request Stream · Freight Allocation Actions',        icon: 'M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12', accent: 'bg-orange-900 border-orange-800 text-orange-400' },
  '/finance':    { title: 'Finance Dashboard',              sub: 'Settlement Tables · Automated Reconciliation · CSV Export', icon: 'M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z', accent: 'bg-amber-900 border-amber-800 text-amber-400' },
  '/reporting':  { title: 'Reporting Portal',               sub: 'KPI Monitoring · SLA Compliance Matrix · PDF Generation',   icon: 'M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z', accent: 'bg-blue-900 border-blue-800 text-blue-400' },
  '/admin':      { title: 'Admin Panel',                    sub: 'User Lifecycle Management · Role Registry · Cluster Health', icon: 'M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z M15 12a3 3 0 11-6 0 3 3 0 016 0z', accent: 'bg-slate-900 border-slate-800 text-slate-400' },
  '/fleet':      { title: 'Fleet Management',               sub: 'Drivers · Vehicles & Equipment · Availability Tracking',      icon: 'M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12', accent: 'bg-teal-900 border-teal-800 text-teal-400' },
}

function LiveClock() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <span className="tabular-nums font-bold text-gray-700 tracking-wider">
      {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
    </span>
  )
}

export default function AppShell() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const meta = PAGE_META[pathname] ?? { title: 'SmartLogix Console', sub: 'Unified Freight & Fulfillment Infrastructure', icon: 'M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z', accent: 'bg-purple-900 border-purple-800 text-purple-400' }

  const initials = user?.name
    ? user.name.split(' ').map((p: string) => p[0]).join('').toUpperCase().slice(0, 2)
    : user?.username?.slice(0, 2).toUpperCase() ?? 'U'

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 font-sans antialiased text-slate-800">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Row */}
        <header className="bg-white border-b border-gray-200 px-6 flex items-center justify-between shrink-0 h-16 shadow-sm shadow-slate-100/40 z-10">
          
          {/* Left Side: Module Identity Metadata */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className={`flex-shrink-0 w-9 h-9 rounded-xl border flex items-center justify-center shadow-inner ${meta.accent}`}>
              <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d={meta.icon} />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="text-gray-900 font-extrabold text-sm uppercase tracking-wider leading-none">{meta.title}</h1>
              <p className="text-gray-400 text-[11px] font-medium mt-1 truncate hidden sm:block tracking-wide">{meta.sub}</p>
            </div>
          </div>

          {/* Right Side: Network Telemetry & Session Management */}
          <div className="flex items-center gap-4 shrink-0">
            
            {/* Sync Telemetry / Clock */}
            <div className="hidden md:flex items-center gap-2 text-xs font-mono bg-gray-100/80 px-3 py-1.5 rounded-lg border border-gray-200/60">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
              <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wider mr-1">System Time:</span>
              <LiveClock />
            </div>

            {/* Operator Control Node */}
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="w-8 h-8 rounded-xl bg-purple-900 border border-purple-700/40 flex items-center justify-center shadow-md">
                <span className="text-white text-xs font-black tracking-tighter leading-none">{initials}</span>
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-gray-900 text-xs font-bold leading-none tracking-tight">{user?.name ?? user?.username ?? 'Operator'}</p>
                <p className="text-purple-600 text-[9px] mt-1 font-extrabold uppercase tracking-widest leading-none bg-purple-50 px-1.5 py-0.5 rounded border border-purple-100">
                  {user?.role ?? 'VIEWER'}
                </p>
              </div>
              
              <button
                onClick={handleLogout}
                title="Disconnect from platform session"
                className="ml-2 p-2 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all duration-150"
              >
                <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        {/* Global Stage Render Area */}
        <main className="flex-1 p-6 overflow-y-auto bg-gray-50/50">
          <Outlet />
        </main>
      </div>
    </div>
  )
}