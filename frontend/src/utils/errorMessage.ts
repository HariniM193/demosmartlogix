/**
 * errorMessage.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Central utility for turning any thrown value into a safe, user-readable
 * string. Never returns "[object Object]" or raw JSON.
 *
 * Usage:
 *   import { getErrorMessage } from '../../utils/errorMessage'
 *   catch (e) { setErr(getErrorMessage(e)) }
 */

/** Safely extract a string from an unknown value. Returns '' if not stringifiable. */
function safeStr(val: unknown): string {
  if (typeof val === 'string' && val.trim()) return val.trim()
  if (typeof val === 'number')               return String(val)
  return ''
}

/**
 * Maps an HTTP status code to a friendly, actionable message.
 * Falls back to the backend's own message when it is a plain string.
 */
export function getErrorMessage(error: unknown): string {
  if (!error) return 'An unexpected error occurred.'

  const e      = error as any
  const status = e?.response?.status as number | undefined
  const body   = e?.response?.data

  // ── Body message extraction ───────────────────────────────────────────────
  // Accept string at body.message, body.error, body.detail, or body itself.
  const bodyMsg =
    safeStr(body?.message) ||
    safeStr(body?.error)   ||
    safeStr(body?.detail)  ||
    (typeof body === 'string' ? body.trim() : '')

  // ── HTTP status-specific messages ─────────────────────────────────────────
  switch (status) {
    case 400:
      return bodyMsg || 'Invalid request — please check your input and try again.'
    case 401:
      return 'Session expired. Please log in again.'
    case 403:
      return 'You do not have permission to perform this action.'
    case 404:
      return bodyMsg || 'The requested resource was not found.'
    case 405:
      return 'This operation is not allowed.'
    case 409:
      return bodyMsg || 'This action conflicts with existing data. Please refresh and try again.'
    case 422:
      return bodyMsg || 'Validation failed — please check your input.'
    case 429:
      return 'Too many requests. Please wait a moment and try again.'
    default:
      break
  }

  if (status !== undefined && status >= 500) {
    return 'A server error occurred. Please try again or contact support.'
  }

  // ── Network / no-response errors ──────────────────────────────────────────
  if (!status) {
    if (
      e?.code === 'ERR_NETWORK'   ||
      e?.code === 'ECONNREFUSED'  ||
      e?.message?.includes('Network Error')
    ) {
      return 'Cannot reach the service. Please check your connection and ensure all services are running.'
    }
  }

  // ── Fallback: use body message, then error.message ────────────────────────
  return bodyMsg || safeStr(e?.message) || 'An unexpected error occurred.'
}
