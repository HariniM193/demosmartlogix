interface PermissionDeniedProps {
  resource?: string
}

export default function PermissionDenied({ resource }: PermissionDeniedProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
        <svg className="w-6 h-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
        </svg>
      </div>
      <p className="text-slate-700 font-semibold text-sm">Access Restricted</p>
      <p className="text-slate-400 text-xs max-w-xs text-center">
        Your role does not have permission to access {resource ?? 'this resource'}.
        Contact your administrator if you believe this is an error.
      </p>
    </div>
  )
}
