import { useState } from 'react'
import StatusPill from '../../../components/StatusPill'
import { managerService } from '../../../api/services/managerService'
import { inp, lbl, ModalShell, DeleteConfirm, KpiCard } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

// ── Merchant Modal ─────────────────────────────────────────────────────────────
function MerchantModal({ merchant, onClose, onSaved }: {
  merchant?: any; onClose: () => void; onSaved: () => void
}) {
  const isEdit = !!merchant
  const parseJson = (j: string | undefined) => { try { return JSON.parse(j ?? '{}') } catch { return {} } }
  const ci = parseJson(merchant?.contactInfoJson)
  const bi = parseJson(merchant?.billingTermsJson)

  const [name,         setName]         = useState(merchant?.name ?? '')
  const [contactName,  setContactName]  = useState(ci.name    ?? ci.contactName  ?? '')
  const [contactEmail, setContactEmail] = useState(ci.email   ?? ci.contactEmail ?? '')
  const [contactPhone, setContactPhone] = useState(ci.phone   ?? ci.contactPhone ?? '')
  const [billingTerms, setBillingTerms] = useState(bi.terms   ?? bi.billingTerms ?? '')
  const [currency,     setCurrency]     = useState(bi.currency ?? 'INR')
  const [status,       setStatus]       = useState(merchant?.status ?? 'ACTIVE')
  const [saving,       setSaving]       = useState(false)
  const [err,          setErr]          = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setErr('')
    const body = {
      name,
      contactInfoJson:  JSON.stringify({ name: contactName, email: contactEmail, phone: contactPhone }),
      billingTermsJson: JSON.stringify({ terms: billingTerms, currency }),
      status,
    }
    try {
      if (isEdit) await managerService.updateMerchant(merchant.merchantId ?? merchant.id, body)
      else        await managerService.createMerchant(body)
      onSaved()
    } catch (ex: unknown) { setErr(getErrorMessage(ex)) }
    finally { setSaving(false) }
  }

  return (
    <ModalShell title={isEdit ? `Edit Merchant — ${merchant.merchantId ?? merchant.id}` : 'New Merchant'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={err} onDismiss={() => setErr('')} />
        <div>
          <label className={lbl}>Merchant Name <span className="text-red-400">*</span></label>
          <input value={name} onChange={e => setName(e.target.value)} required placeholder="Acme Retail" className={inp} />
        </div>
        <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 space-y-3">
          <p className="text-xs font-semibold text-slate-600">Contact Information</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className={lbl}>Contact Name</label>
              <input value={contactName} onChange={e => setContactName(e.target.value)} placeholder="Arjun Kumar" className={inp} />
            </div>
            <div>
              <label className={lbl}>Email</label>
              <input type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="arjun@acme.com" className={inp} />
            </div>
            <div>
              <label className={lbl}>Phone</label>
              <input value={contactPhone} onChange={e => setContactPhone(e.target.value)} placeholder="+91 98765 43210" className={inp} />
            </div>
          </div>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 space-y-3">
          <p className="text-xs font-semibold text-slate-600">Billing Terms</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className={lbl}>Terms</label>
              <input value={billingTerms} onChange={e => setBillingTerms(e.target.value)} placeholder="NET30" className={inp} />
            </div>
            <div>
              <label className={lbl}>Currency</label>
              <input value={currency} onChange={e => setCurrency(e.target.value)} placeholder="INR" className={inp} />
            </div>
            <div>
              <label className={lbl}>Status</label>
              <select value={status} onChange={e => setStatus(e.target.value)} className={inp}>
                <option>ACTIVE</option><option>INACTIVE</option><option>SUSPENDED</option>
              </select>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
          <button type="submit" disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition disabled:opacity-50">
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Merchant'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

// ── Merchants Tab ──────────────────────────────────────────────────────────────
export default function MerchantsTab({ merchants, onRefresh }: { merchants: any[]; onRefresh: () => void }) {
  const [modalMerchant, setModalMerchant] = useState<any | 'new' | null>(null)
  const [deleteTarget,  setDeleteTarget]  = useState<any>(null)
  const [deleting,      setDeleting]      = useState(false)
  const [search,        setSearch]        = useState('')

  const activeMerchants = merchants.filter(m => (m.status ?? '').toUpperCase() === 'ACTIVE').length

  const filtered = merchants.filter(m => {
    const q = search.trim().toLowerCase()
    return !q ||
      (m.name ?? '').toLowerCase().includes(q) ||
      String(m.merchantId ?? m.id ?? '').toLowerCase().includes(q)
  })

  const deleteM = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await managerService.deleteMerchant(deleteTarget.merchantId ?? deleteTarget.id)
      setDeleteTarget(null); onRefresh()
    } finally { setDeleting(false) }
  }

  const getContactInfo = (m: any) => {
    try { const c = JSON.parse(m.contactInfoJson ?? '{}'); return c.email ?? c.name ?? '—' } catch { return '—' }
  }
  const getBillingTerms = (m: any) => {
    try { const b = JSON.parse(m.billingTermsJson ?? '{}'); return [b.terms, b.currency].filter(Boolean).join(' · ') || '—' } catch { return '—' }
  }

  return (
    <div className="space-y-4">
      {(modalMerchant === 'new' || (modalMerchant && modalMerchant !== 'new')) && (
        <MerchantModal
          merchant={modalMerchant === 'new' ? undefined : modalMerchant}
          onClose={() => setModalMerchant(null)}
          onSaved={() => { setModalMerchant(null); onRefresh() }}
        />
      )}
      {deleteTarget && (
        <DeleteConfirm
          label={deleteTarget.name}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={deleteM}
          deleting={deleting}
        />
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Merchants',  value: merchants.length,  color: 'text-slate-800',   sub: 'Registered' },
          { label: 'Active',           value: activeMerchants,   color: 'text-emerald-600',  sub: 'Operational' },
          { label: 'Inactive',         value: merchants.filter(m => (m.status ?? '').toUpperCase() === 'INACTIVE').length, color: 'text-amber-600', sub: 'Deactivated' },
          { label: 'Suspended',        value: merchants.filter(m => (m.status ?? '').toUpperCase() === 'SUSPENDED').length, color: 'text-red-500', sub: 'Blocked' },
        ].map(k => (
          <KpiCard key={k.label} label={k.label} value={k.value} sub={k.sub} color={k.color} />
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative">
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or ID…"
            className="pl-7 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 w-52" />
        </div>
        <span className="text-slate-400 text-xs">{filtered.length} merchant{filtered.length !== 1 ? 's' : ''}</span>
        <button onClick={() => setModalMerchant('new')}
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Merchant
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {merchants.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">No merchants registered yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['ID','Name','Status','Contact','Billing Terms','Actions'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-slate-500 font-semibold uppercase tracking-wide text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(m => {
                  const mid = m.merchantId ?? m.id
                  const st  = (m.status ?? 'ACTIVE').toUpperCase()
                  const stVariant = st === 'ACTIVE' ? 'success' : st === 'SUSPENDED' ? 'error' : 'pending'
                  return (
                    <tr key={mid} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-bold text-blue-700">{mid}</td>
                      <td className="px-4 py-3 text-slate-800 font-medium whitespace-nowrap">{m.name ?? '—'}</td>
                      <td className="px-4 py-3">
                        <StatusPill status={stVariant} label={m.status ?? '—'} />
                      </td>
                      <td className="px-4 py-3 text-slate-600">{getContactInfo(m)}</td>
                      <td className="px-4 py-3 text-slate-600">{getBillingTerms(m)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => setModalMerchant(m)}
                            className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition">Edit</button>
                          <button onClick={() => setDeleteTarget(m)}
                            className="text-xs px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition">Delete</button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {filtered.length === 0 && merchants.length > 0 && (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">No merchants match your search.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
