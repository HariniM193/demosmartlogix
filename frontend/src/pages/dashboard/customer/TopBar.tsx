export default function TopBar({ user, onLogout }: { user: any; onLogout: () => void }) {
  const initials = user?.name
    ? user.name.split(' ').map((p: string) => p[0]).join('').toUpperCase().slice(0, 2)
    : user?.username?.slice(0, 2).toUpperCase() ?? 'CU'

  return (
    <header className="bg-white border-b border-slate-200 shadow-sm px-6 py-3 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shadow-sm">
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
          </svg>
        </div>
        <span className="font-bold text-slate-800 text-sm tracking-tight">SmartLogix</span>
        <span className="hidden sm:inline text-slate-300 text-xs select-none">Customer Portal</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shadow-sm">
          <span className="text-white text-xs font-bold leading-none">{initials}</span>
        </div>
        <div className="hidden sm:block text-right">
          <p className="text-slate-700 text-xs font-semibold leading-none">{user?.name ?? user?.username ?? 'Customer'}</p>
          <p className="text-pink-500 text-[10px] mt-0.5 font-semibold">CUSTOMER</p>
        </div>
        <button onClick={onLogout} title="Sign out"
          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
          </svg>
        </button>
      </div>
    </header>
  )
}
