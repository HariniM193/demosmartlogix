export type DispatcherTab = 'overview' | 'manifests' | 'fleet' | 'exceptions' | 'returns'

export const DLQ_THRESHOLD = 3

export const statusVariant = (s: string | undefined): string => {
  const map: Record<string, string> = {
    OPTIMIZED:          'info',
    MANUALLY_OPTIMIZED: 'warning',
    DISPATCHED:         'pending',
    STARTED:            'info',
    COMPLETED:          'success',
    CANCELLED:          'error',
    DELETED:            'error',
  }
  return map[s?.toUpperCase() ?? ''] ?? 'pending'
}

export const SpinIcon = () => (
  <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
)

export const XIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
)
