import { useState, useEffect, useCallback } from 'react'
import StatusPill from '../../../components/StatusPill'
import LoadingSpinner from '../../../components/LoadingSpinner'
import ApiError from '../../../components/ApiError'
import ErrorBanner from '../../../components/ErrorBanner'
import { managerService } from '../../../api/services/managerService'
import { useAuth } from '../../../context/AuthContext'
import { getErrorMessage } from '../../../utils/errorMessage'
import { inp, lbl, parseContact, parseBilling } from './shared'

// ── Merchant Modal ────────────────────────────────────────────────────────────
function MerchantModal({ existing, onClose, onSaved }: {
  existing?: any; onClose: () => void; onSaved: () => void
}) {
  const isEdit  = !!existing
  const contact = parseContact(existing?.contactInfoJson)
  const billing = parseBilling(existing?.billingTermsJson)

  const [username,      setUsername]      = useState(existing?.username ?? '')
  const [name,          setName]          = useState(existing?.name ?? '')
  const [email,         setEmail]         = useState(contact.email ?? '')
  const [phone,         setPhone]         = useState(contact.phone ?? '')
  const [serviceZoneId, setServiceZoneId] = useState(contact.serviceZoneId ?? '')
  const [terms,         setTerms]         = useState(billing.terms ?? '')
  const [status,        setStatus]        = useState(existing?.status ?? 'ACTIVE')
  const [saving,        setSaving]        = useState(false)
  const [err,           setErr]           = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setErr('')
    const body = {
      username: username || null,
      name,
      contactInfoJson:  JSON.stringify({ email: email || null, phone: phone || null, serviceZoneId: serviceZoneId || null }),
      billingTermsJson: JSON.stringify({ terms: terms || null }),
      status,
    }
    try {
      if (isEdit) await managerService.updateMerchant(existing.merchantId ?? existing.id, body)
      else        await managerService.createMerchant(body)
      onSaved()
    } catch (ex: unknown) { setErr(getErrorMessage(ex)) }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden max-h-[92vh] flex flex-col">
        <div className={`${isEdit ? 'bg-teal-700' : 'bg-emerald-700'} px-6 py-4 flex items-center justify-between shrink-0`}>
          <div>
            <h3 className="text-white font-semibold text-sm">{isEdit ? 'Edit Merchant' : 'Register Merchant'}</h3>
            <p className="text-white/70 text-xs mt-0.5">{isEdit ? `Editing: ${existing?.name}` : 'Add a new merchant to the platform'}</p>
          </div>
          <button type="button" onClick={onClose} className="text-white/70 hover:text-white transition">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={submit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 space-y-4 overflow-y-auto flex-1">
            <ErrorBanner message={err} onDismiss={() => setErr('')} />

            {/* Login username — links this merchant to an auth account */}
            <div>
              <label className={lbl}>
                Login Username <span className="text-red-400">*</span>
                <span className="text-slate-400 font-normal ml-1">(must match the merchant's auth account username)</span>
              </label>
              <input value={username} onChange={e => setUsername(e.target.value)} required
                placeholder="e.g. merchant_john" className={inp} />
              <p className="text-slate-400 text-[10px] mt-1">
                This is the username the merchant uses to log in. Orders will be routed to this merchant's queue.
              </p>
            </div>

            <div>
              <label className={lbl}>Merchant Name <span className="text-red-400">*</span></label>
              <input value={name} onChange={e => setName(e.target.value)} required placeholder="Global Merchant Ltd." className={inp} />
            </div>
            <div>
              <p className="text-slate-600 text-xs font-semibold uppercase tracking-wide mb-2.5">Contact Information</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Email</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="merchant@example.com" className={inp} />
                </div>
                <div>
                  <label className={lbl}>Phone</label>
                  <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" className={inp} />
                </div>
                <div className="col-span-2">
                  <label className={lbl}>Service Zone ID</label>
                  <input value={serviceZoneId} onChange={e => setServiceZoneId(e.target.value)} placeholder="ZONE-SOUTH" className={inp} />
                </div>
              </div>
            </div>
            <div>
              <label className={lbl}>Billing Terms <span className="text-slate-400 font-normal">(optional)</span></label>
              <input value={terms} onChange={e => setTerms(e.target.value)} placeholder="Net-30, monthly invoicing" className={inp} />
            </div>
            <div>
              <label className={lbl}>Status</label>
              <select value={status} onChange={e => setStatus(e.target.value)} className={inp}>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
          </div>
          <div className="px-6 py-4 border-t border-slate-100 flex gap-3 shrink-0">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className={`flex-1 py-2.5 rounded-lg ${isEdit ? 'bg-teal-700 hover:bg-teal-800' : 'bg-emerald-700 hover:bg-emerald-800'} text-white text-sm font-medium disabled:opacity-60 transition`}>
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Register Merchant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Manage Merchants Tab ──────────────────────────────────────────────────────
export default function ManageMerchantsTab() {
  const { user }   = useAuth()
  const role       = user?.role?.toUpperCase() ?? ''
  const isAdmin    = ['ADMIN', 'SUPER_ADMIN', 'LOGISTICS_MANAGER'].includes(role)
  const canEdit    = isAdmin
  const canDelete  = ['ADMIN', 'SUPER_ADMIN'].includes(role)   // LOGISTICS_MANAGER cannot delete

  const [merchants,    setMerchants]    = useState<any[]>([])
  const [search,       setSearch]       = useState('')
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState<any>(null)
  const [modalData,    setModalData]    = useState<any | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ id: number | string; name: string } | null>(null)
  const [deleting,     setDeleting]     = useState(false)
  const [deleteErr,    setDeleteErr]    = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const res = await managerService.getAllMerchants()
      setMerchants(res.data ?? [])
    } catch (e) { setError(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true); setDeleteErr('')
    try {
      await managerService.deleteMerchant(deleteTarget.id)
      setDeleteTarget(null); load()
    } catch (ex: unknown) {
      setDeleteErr(getErrorMessage(ex))
    } finally { setDeleting(false) }
  }

  if (loading) return <LoadingSpinner message="Loading merchants…" />
  if (error)   return <ApiError message={error?.response?.data?.message || error?.message} status={error?.response?.status} onRetry={load} />

  const activeCount = merchants.filter(m => (m.status ?? m.merchantStatus)?.toUpperCase() === 'ACTIVE').length
  const zoneCount   = new Set(
    merchants.map(m => parseContact(m.contactInfoJson).serviceZoneId ?? m.serviceZoneId ?? m.zone).filter(Boolean)
  ).size

  const filtered = search.trim()
    ? merchants.filter(m => {
        const q = search.toLowerCase()
        const c = parseContact(m.contactInfoJson)
        return (m.name ?? '').toLowerCase().includes(q)
          || (c.serviceZoneId ?? '').toLowerCase().includes(q)
          || String(m.merchantId ?? m.id ?? '').includes(q)
      })
    : merchants

  return (
    <div className="space-y-6">
      {/* Modal */}
      {modalData !== null && (
        <MerchantModal
          existing={Object.keys(modalData).length > 0 ? modalData : undefined}
          onClose={() => setModalData(null)}
          onSaved={() => { setModalData(null); load() }}
        />
      )}

      {/* Delete confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
              </div>
              <div>
                <p className="text-slate-800 font-semibold text-sm">Delete Merchant?</p>
                <p className="text-slate-500 text-xs mt-0.5">
                  <span className="font-mono font-semibold text-slate-700">{deleteTarget.name}</span> will be permanently removed.
                </p>
              </div>
            </div>
            <ErrorBanner message={deleteErr} onDismiss={() => setDeleteErr('')} />
            <p className="text-slate-400 text-xs">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => { setDeleteTarget(null); setDeleteErr('') }}
                className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition">
                Cancel
              </button>
              <button onClick={confirmDelete} disabled={deleting}
                className="flex-1 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium disabled:opacity-60 transition">
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Total Merchants', value: merchants.length, sub: 'Registered in system',   color: 'text-slate-900'   },
          { label: 'Active',          value: activeCount,       sub: 'Currently operational', color: 'text-emerald-600' },
          { label: 'Zones Covered',   value: zoneCount,         sub: 'Unique service zones',  color: 'text-teal-600'   },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{k.label}</p>
            <p className={`text-3xl font-bold mt-1 ${k.color}`}>{k.value}</p>
            <p className="text-slate-400 text-xs mt-1">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Merchant Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm">Registered Merchants</h2>
            <p className="text-slate-400 text-xs mt-0.5">{merchants.length} total</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none"
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search by name or zone…"
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 w-52" />
            </div>
            {isAdmin && (
              <button onClick={() => setModalData({})}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium transition">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Add Merchant
              </button>
            )}
          </div>
        </div>

        {merchants.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3 text-center px-6">
            <p className="text-slate-500 text-sm font-semibold">No merchants registered yet</p>
            {isAdmin
              ? <button onClick={() => setModalData({})} className="text-teal-600 text-xs underline underline-offset-2">Register first merchant</button>
              : <p className="text-slate-400 text-xs">Merchants are onboarded by an Admin.</p>
            }
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-center px-6">
            <p className="text-slate-500 text-sm font-semibold">No merchants match your search.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-left">
                  {['Merchant ID','Username','Name','Email','Phone','Service Zone','Status',...(canEdit ? [''] : [])].map(h => (
                    <th key={h} className="px-6 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(m => {
                  const id      = m.merchantId ?? m.id
                  const contact = parseContact(m.contactInfoJson)
                  const email   = contact.email   ?? m.email   ?? '—'
                  const phone   = contact.phone   ?? m.phone   ?? '—'
                  const zone    = contact.serviceZoneId ?? m.serviceZoneId ?? m.zone ?? '—'
                  const status  = m.status ?? m.merchantStatus ?? null
                  return (
                    <tr key={id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-3.5 font-mono text-xs text-teal-700 font-semibold">{id ?? '—'}</td>
                      <td className="px-6 py-3.5 text-xs font-mono">
                        {m.username
                          ? <span className="text-slate-700">{m.username}</span>
                          : <span className="text-red-400 italic">not set</span>}
                      </td>
                      <td className="px-6 py-3.5 text-slate-800 font-medium">{m.name ?? m.merchantName ?? '—'}</td>
                      <td className="px-6 py-3.5 text-slate-500 text-xs">{email}</td>
                      <td className="px-6 py-3.5 text-slate-500 text-xs">{phone}</td>
                      <td className="px-6 py-3.5 text-slate-500 text-xs font-mono">{zone}</td>
                      <td className="px-6 py-3.5">
                        {status
                          ? <StatusPill status={status.toUpperCase() === 'ACTIVE' ? 'active' : 'inactive'} label={status} />
                          : <span className="text-slate-400 text-xs">—</span>
                        }
                      </td>
                      {canEdit && (
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-1">
                            <button onClick={() => setModalData(m)}
                              className="p-1.5 rounded text-slate-400 hover:text-teal-600 hover:bg-teal-50 transition" title="Edit">
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
                              </svg>
                            </button>
                            {canDelete && (
                              <button onClick={() => setDeleteTarget({ id, name: m.name ?? String(id) })}
                                className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition" title="Delete">
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div className="px-6 py-2 bg-slate-50 border-t border-slate-100">
              <p className="text-slate-400 text-xs">
                {filtered.length} merchant{filtered.length !== 1 ? 's' : ''}
                {search.trim() ? ` matching "${search}"` : ' total'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
