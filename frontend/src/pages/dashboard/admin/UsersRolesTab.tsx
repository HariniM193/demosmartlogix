import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { authService } from '../../../api/services/authService'
import { inp, lbl, SectionHeader, roleBadge } from './shared'
import ErrorBanner from '../../../components/ErrorBanner'
import { getErrorMessage } from '../../../utils/errorMessage'

export default function UsersRolesTab() {
  const [users,        setUsers]        = useState<any[]>([])
  const [roles,        setRoles]        = useState<any[]>([])
  const [permissions,  setPermissions]  = useState<any[]>([])
  const [loading,      setLoading]      = useState(true)
  const [msg,          setMsg]          = useState('')
  const [err,          setErr]          = useState('')
  const [updatingUser, setUpdatingUser] = useState<string | null>(null)
  const [deletingUser, setDeletingUser] = useState<string | null>(null)
  const [confirmDel,   setConfirmDel]   = useState<string | null>(null)
  const [deletingRole, setDeletingRole] = useState<any>(null)
  const [userSearch,   setUserSearch]   = useState('')

  const [regForm, setRegForm] = useState({ username: '', password: '', role: 'VIEWER' })
  const [regSaving,  setRegSaving]  = useState(false)
  const [regMsg,     setRegMsg]     = useState('')
  const [regErr,     setRegErr]     = useState('')

  const [roleForm, setRoleForm] = useState({ roleName: '', description: '' })
  const [roleSaving, setRoleSaving] = useState(false)
  const [roleMsg,    setRoleMsg]    = useState('')
  const [roleErr,    setRoleErr]    = useState('')

  const [permForm, setPermForm] = useState({ name: '', module: '', description: '' })
  const [permSaving, setPermSaving] = useState(false)
  const [permMsg,    setPermMsg]    = useState('')
  const [permErr,    setPermErr]    = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const [u, r, p] = await Promise.allSettled([
      authService.getAllUsers(),
      authService.getAllRoles(),
      authService.getAllPermissions(),
    ])
    setUsers(u.status === 'fulfilled' ? ((u.value.data ?? []) as any[]).filter(x => (x.role ?? '').toUpperCase() !== 'ADMIN') : [])
    setRoles(r.status === 'fulfilled' ? r.value.data ?? [] : [])
    setPermissions(p.status === 'fulfilled' ? p.value.data ?? [] : [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const roleOptions = (roles.length > 0
    ? roles.map((r: any) => r.roleName ?? r.name ?? r)
    : ['LOGISTICS_MANAGER','DISPATCHER','DRIVER','FINANCE_OFFICER','CARRIER_MANAGER','CARRIER_OPS','MERCHANT','CUSTOMER','VIEWER']
  ).filter((r: string) => r.toUpperCase() !== 'ADMIN')

  const changeRole = async (username: string, newRole: string) => {
    setUpdatingUser(username); setMsg(''); setErr('')
    try {
      await authService.updateUserRole(username, newRole)
      setMsg(`Role for "${username}" updated to ${newRole}`)
      toast.success(`Role for "${username}" updated to ${newRole}`)
      load()
    } catch (e: unknown) { setErr(getErrorMessage(e)); toast.error(getErrorMessage(e)) }
    finally { setUpdatingUser(null) }
  }

  const deleteUser = async (username: string) => {
    setDeletingUser(username); setConfirmDel(null); setMsg(''); setErr('')
    try {
      await authService.deleteUser(username)
      setMsg(`User "${username}" deleted.`)
      toast.success(`User "${username}" deleted`)
      load()
    } catch (e: unknown) { setErr(getErrorMessage(e)); toast.error(getErrorMessage(e)) }
    finally { setDeletingUser(null) }
  }

  const submitRegister = async (e: React.FormEvent) => {
    e.preventDefault(); setRegSaving(true); setRegErr(''); setRegMsg('')
    try {
      await authService.register(regForm)
      setRegMsg(`User "${regForm.username}" registered.`)
      toast.success(`User "${regForm.username}" registered`)
      setRegForm({ username: '', password: '', role: 'VIEWER' }); load()
    } catch (ex: unknown) { setRegErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex)) }
    finally { setRegSaving(false) }
  }

  const submitRole = async (e: React.FormEvent) => {
    e.preventDefault(); setRoleSaving(true); setRoleErr(''); setRoleMsg('')
    try {
      await authService.createRole(roleForm)
      setRoleMsg(`Role "${roleForm.roleName}" created.`)
      toast.success(`Role "${roleForm.roleName}" created`)
      setRoleForm({ roleName: '', description: '' }); load()
    } catch (ex: unknown) { setRoleErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex)) }
    finally { setRoleSaving(false) }
  }

  const submitPerm = async (e: React.FormEvent) => {
    e.preventDefault(); setPermSaving(true); setPermErr(''); setPermMsg('')
    try {
      await authService.createPermission(permForm)
      setPermMsg(`Permission "${permForm.name}" created.`)
      toast.success(`Permission "${permForm.name}" created`)
      setPermForm({ name: '', module: '', description: '' }); load()
    } catch (ex: unknown) { setPermErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex)) }
    finally { setPermSaving(false) }
  }

  const deleteRole = async (r: any) => {
    const id = r.id ?? r.roleId
    if (!id) return
    setDeletingRole(id)
    try { await authService.deleteRole(id); toast.success('Role deleted'); load() }
    catch (ex: unknown) { setErr(getErrorMessage(ex)); toast.error(getErrorMessage(ex)) }
    finally { setDeletingRole(null) }
  }

  const filteredUsers = userSearch.trim()
    ? users.filter(u => (u.username ?? '').toLowerCase().includes(userSearch.toLowerCase()) || (u.role ?? '').toLowerCase().includes(userSearch.toLowerCase()))
    : users

  if (loading) return <div className="flex justify-center py-16"><div className="w-6 h-6 border-2 border-slate-300 border-t-indigo-500 rounded-full animate-spin" /></div>

  return (
    <div className="space-y-6">
      {/* Register New User */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <SectionHeader title="Register New User" sub="Create a new platform account with an assigned role" />
        <div className="p-6">
          <ErrorBanner message={regErr} onDismiss={() => setRegErr('')} />
          {regMsg && <div className="mb-4 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">✓ {regMsg}</div>}
          <form onSubmit={submitRegister} className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className={lbl}>Username <span className="text-red-400">*</span></label>
              <input name="username" value={regForm.username} onChange={e => setRegForm(f => ({ ...f, username: e.target.value }))}
                required placeholder="john.doe" className={inp} />
            </div>
            <div>
              <label className={lbl}>Password <span className="text-red-400">*</span></label>
              <input name="password" type="password" value={regForm.password}
                onChange={e => setRegForm(f => ({ ...f, password: e.target.value }))}
                required placeholder="••••••••" className={inp} />
            </div>
            <div>
              <label className={lbl}>Role <span className="text-red-400">*</span></label>
              <select value={regForm.role} onChange={e => setRegForm(f => ({ ...f, role: e.target.value }))} className={inp}>
                {roleOptions.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div className="flex items-end">
              <button type="submit" disabled={regSaving}
                className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 transition">
                {regSaving ? 'Registering…' : 'Register User'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* User List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-slate-800 font-semibold text-sm flex items-center gap-2">
              User Registry
              <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold border border-red-200">Admin Only</span>
            </h2>
            <p className="text-slate-400 text-xs mt-0.5">{users.length} registered users</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none"
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input value={userSearch} onChange={e => setUserSearch(e.target.value)}
                placeholder="Search users…"
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-400 w-44" />
            </div>
            <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs hover:bg-slate-50 transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        {msg && <div className="mx-6 mt-4 px-4 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">✓ {msg}</div>}
        {err && <div className="mx-6 mt-4"><ErrorBanner message={err} onDismiss={() => setErr('')} /></div>}

        {users.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-slate-400 text-sm">No users found or endpoint not available.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['ID', 'Username', 'Current Role', 'Change Role', ''].map(h => (
                    <th key={h} className="px-6 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u: any) => {
                  const username = u.username ?? u.name ?? '—'
                  const role     = u.role ?? u.roleName ?? '—'
                  const uid      = u.id ?? u.userId ?? username
                  return (
                    <tr key={uid} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-400">{uid}</td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
                            <span className="text-indigo-700 text-xs font-bold">{username.slice(0,2).toUpperCase()}</span>
                          </div>
                          <span className="font-semibold text-slate-800">{username}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold ${roleBadge(role)}`}>{role}</span>
                      </td>
                      <td className="px-6 py-3.5">
                        <select defaultValue={role} disabled={updatingUser === username}
                          onChange={e => changeRole(username, e.target.value)}
                          className="px-2 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-400 disabled:opacity-50">
                          {roleOptions.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </td>
                      <td className="px-6 py-3.5 text-xs">
                        {updatingUser === username ? (
                          <span className="text-blue-500 flex items-center gap-1">
                            <span className="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />Updating…
                          </span>
                        ) : deletingUser === username ? (
                          <span className="text-red-400 flex items-center gap-1">
                            <span className="w-3 h-3 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />Deleting…
                          </span>
                        ) : confirmDel === username ? (
                          <span className="flex items-center gap-1.5">
                            <span className="text-slate-500 text-[10px]">Sure?</span>
                            <button onClick={() => deleteUser(username)}
                              className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-semibold hover:bg-red-700 transition">
                              Yes
                            </button>
                            <button onClick={() => setConfirmDel(null)}
                              className="px-2 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-semibold hover:bg-slate-300 transition">
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button onClick={() => setConfirmDel(username)} title="Delete user"
                            className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                            </svg>
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div className="px-6 py-2 bg-slate-50 border-t border-slate-100">
              <p className="text-slate-400 text-xs">{filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}{userSearch ? ` matching "${userSearch}"` : ''}</p>
            </div>
          </div>
        )}
      </div>

      {/* Role Registry */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <SectionHeader title="Role Registry" sub={`${roles.length} roles defined in the system`} />
        {roles.length === 0 ? (
          <div className="py-8 text-center"><p className="text-slate-400 text-sm">No roles found</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Role ID', 'Role Name', 'Description', ''].map(h => (
                    <th key={h} className="px-6 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roles.map((r: any) => {
                  const roleId = r.id ?? r.roleId
                  const name   = r.roleName ?? r.name ?? '—'
                  return (
                    <tr key={roleId} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-400">{roleId ?? '—'}</td>
                      <td className="px-6 py-3.5">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold ${roleBadge(name)}`}>{name}</span>
                      </td>
                      <td className="px-6 py-3.5 text-slate-500 text-xs">{r.description ?? '—'}</td>
                      <td className="px-6 py-3.5 text-right">
                        <button onClick={() => deleteRole(r)} disabled={deletingRole === roleId}
                          className="text-xs text-red-500 hover:text-red-700 font-medium disabled:opacity-40 transition">
                          {deletingRole === roleId ? 'Deleting…' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <form onSubmit={submitRole} className="px-6 py-4 border-t border-slate-100 space-y-3">
          <p className="text-slate-600 text-xs font-semibold">Create Custom Role</p>
          <ErrorBanner message={roleErr} onDismiss={() => setRoleErr('')} />
          {roleMsg && <p className="text-emerald-600 text-xs">✓ {roleMsg}</p>}
          <div className="flex gap-3 flex-wrap">
            <input value={roleForm.roleName} onChange={e => setRoleForm(f => ({ ...f, roleName: e.target.value }))}
              required placeholder="CUSTOM_ROLE"
              className="flex-1 min-w-[140px] px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-400" />
            <input value={roleForm.description} onChange={e => setRoleForm(f => ({ ...f, description: e.target.value }))}
              placeholder="Description (optional)"
              className="flex-1 min-w-[180px] px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-400" />
            <button type="submit" disabled={roleSaving}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-60 transition shrink-0">
              {roleSaving ? 'Creating…' : '+ Create Role'}
            </button>
          </div>
        </form>
      </div>

      {/* Permission Registry */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <SectionHeader title="Permission Registry" sub={`${permissions.length} fine-grained permissions across all modules`} />
        {permissions.length > 0 ? (
          <div className="overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['ID', 'Permission', 'Module', 'Description'].map(h => (
                    <th key={h} className="px-6 py-3 text-slate-500 text-xs font-semibold uppercase tracking-wide text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {permissions.map((p: any) => (
                  <tr key={p.id ?? p.permissionId} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3 font-mono text-xs text-slate-400">{p.id ?? p.permissionId}</td>
                    <td className="px-6 py-3 font-mono text-xs text-emerald-700 font-semibold">{p.name ?? p.permissionName ?? '—'}</td>
                    <td className="px-6 py-3 text-slate-500 text-xs">{p.module ?? '—'}</td>
                    <td className="px-6 py-3 text-slate-500 text-xs">{p.description ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-400 text-sm text-center py-8">No permissions defined yet.</p>
        )}
        <form onSubmit={submitPerm} className="px-6 py-4 border-t border-slate-100 space-y-3">
          <p className="text-slate-600 text-xs font-semibold">Add Permission</p>
          <ErrorBanner message={permErr} onDismiss={() => setPermErr('')} />
          {permMsg && <p className="text-emerald-600 text-xs">✓ {permMsg}</p>}
          <div className="flex gap-3 flex-wrap">
            {[['name','Permission Name','MANIFEST_READ'],['module','Module','manifest'],['description','Description','Read manifests']].map(([k,pl,ph]) => (
              <input key={k} value={(permForm as any)[k]} onChange={e => setPermForm(f => ({ ...f, [k]: e.target.value }))}
                placeholder={ph} required={k !== 'description'}
                className="flex-1 min-w-[130px] px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-400" />
            ))}
            <button type="submit" disabled={permSaving}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60 transition shrink-0">
              {permSaving ? 'Adding…' : '+ Add Permission'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
