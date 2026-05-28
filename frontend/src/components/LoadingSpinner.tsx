interface LoadingSpinnerProps {
  message?: string
}

export default function LoadingSpinner({ message = 'Loading…' }: LoadingSpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative">
        <div className="w-10 h-10 rounded-full border-2 border-slate-100" />
        <div className="w-10 h-10 rounded-full border-2 border-t-blue-500 border-r-transparent border-b-transparent border-l-transparent animate-spin absolute inset-0" />
      </div>
      <div className="text-center">
        <p className="text-slate-500 text-sm font-medium">{message}</p>
        <p className="text-slate-300 text-xs mt-0.5">Connecting to services…</p>
      </div>
    </div>
  )
}
