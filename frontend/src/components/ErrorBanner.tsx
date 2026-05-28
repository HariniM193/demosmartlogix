/**
 * ErrorBanner
 * ─────────────────────────────────────────────────────────────────────────────
 * Displays an error as an amber warning banner — never as raw JSON or a plain
 * red text paragraph. Supports optional dismiss button.
 *
 * Usage:
 *   <ErrorBanner message={err} onDismiss={() => setErr('')} />
 *   <ErrorBanner message={err} />   // no dismiss button
 */
interface ErrorBannerProps {
  message: string
  onDismiss?: () => void
  /** 'warning' (amber, default) | 'error' (red) | 'info' (blue) */
  variant?: 'warning' | 'error' | 'info'
}

export default function ErrorBanner({ message, onDismiss, variant = 'warning' }: ErrorBannerProps) {
  if (!message) return null

  const styles = {
    warning: {
      wrap:  'bg-amber-50 border-amber-200 text-amber-800',
      icon:  'text-amber-500',
      close: 'text-amber-400 hover:text-amber-600',
      path:  'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z',
    },
    error: {
      wrap:  'bg-red-50 border-red-200 text-red-800',
      icon:  'text-red-500',
      close: 'text-red-400 hover:text-red-600',
      path:  'M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z',
    },
    info: {
      wrap:  'bg-blue-50 border-blue-200 text-blue-800',
      icon:  'text-blue-500',
      close: 'text-blue-400 hover:text-blue-600',
      path:  'M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z',
    },
  }[variant]

  return (
    <div role="alert" className={`flex items-start gap-3 px-4 py-3 rounded-lg border ${styles.wrap} text-xs`}>
      {/* Icon */}
      <svg className={`w-4 h-4 shrink-0 mt-0.5 ${styles.icon}`} fill="none" viewBox="0 0 24 24"
        stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d={styles.path} />
      </svg>

      {/* Message — always a string, never raw JSON */}
      <p className="flex-1 leading-relaxed">{String(message)}</p>

      {/* Optional dismiss button */}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className={`shrink-0 transition ${styles.close}`}
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  )
}
