interface ApiErrorProps {
  message: string
  status?: number
  onRetry?: () => void
}

export default function ApiError({ message, status, onRetry }: ApiErrorProps) {
  const is403 = status === 403 ||
    String(message).toLowerCase().includes('forbidden') ||
    String(message).toLowerCase().includes('access denied')

  if (is403) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center shadow-sm">
          <svg className="w-7 h-7 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
          </svg>
        </div>
        <div className="text-center">
          <p className="text-slate-800 font-semibold text-sm">Access Restricted</p>
          <p className="text-slate-400 text-xs mt-1 max-w-xs leading-relaxed">
            Your role does not have permission to view this data.
            Contact your administrator if you believe this is an error.
          </p>
          {status && <p className="text-slate-300 text-xs mt-2 font-mono">HTTP {status} · Forbidden</p>}
        </div>
      </div>
    )
  }

  const isNetwork = !status
  const isServer = status && status >= 500

  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center shadow-sm">
        <svg className="w-7 h-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
        </svg>
      </div>
      <div className="text-center">
        <p className="text-slate-800 font-semibold text-sm">
          {isNetwork ? 'Cannot reach service' : isServer ? 'Service error' : 'Failed to load data'}
        </p>
        <p className="text-slate-400 text-xs mt-1 max-w-sm leading-relaxed">
          {message || 'Could not reach the service. Ensure the gateway and all microservices are running.'}
        </p>
        {status && <p className="text-slate-300 text-xs mt-2 font-mono">HTTP {status}</p>}
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="flex items-center gap-2 mt-1 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium transition"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
          Retry
        </button>
      )}
    </div>
  )
}
