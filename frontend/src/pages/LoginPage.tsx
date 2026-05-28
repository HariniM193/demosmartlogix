import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import apiClient, { PATHS } from '../api/apiClient'
import { homeRouteForRole } from '../utils/roleRoutes'

const ROLES = [
  'ADMIN',
  'LOGISTICS_MANAGER',
  'DISPATCHER',
  'DRIVER',
  'FINANCE_OFFICER', 'FINANCE',
  'CARRIER_MANAGER', 'CARRIER_OPS',
  'MERCHANT', 'CUSTOMER',
  'VIEWER',
]

function RegisterModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ username: '', password: '', confirmPassword: '', role: 'VIEWER' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const handle = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(''); setSuccess('')
    if (form.password !== form.confirmPassword) { setError('Passwords do not match.'); return }
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return }
    setLoading(true)
    try {
      await apiClient.post(`${PATHS.AUTH}/register`, {
        username: form.username,
        password: form.password,
        role: form.role,
      })
      setSuccess(`User "${form.username}" registered as ${form.role}. You can now log in.`)
      setForm({ username: '', password: '', confirmPassword: '', role: 'DISPATCHER' })
    } catch (err: any) {
      const msg = err.response?.data?.message ?? err.response?.data ?? 'Registration failed.'
      setError(typeof msg === 'string' ? msg : 'Registration failed.')
    } finally { setLoading(false) }
  }

  const inp = "w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-300 text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-600/10 transition"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden transition-all">
        <div className="px-6 py-4 bg-slate-900 flex items-center justify-between">
          <div>
            <h2 className="text-white font-bold text-lg tracking-tight">Create an Account</h2>
            <p className="text-slate-300 text-xs mt-0.5">Join the SmartLogix unified network</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition p-1 rounded-lg hover:bg-slate-800">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          {error && <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-medium">{error}</div>}
          {success && <div className="px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">{success}</div>}
          <div>
            <label className="block text-gray-700 text-xs font-semibold uppercase tracking-wider mb-1.5">Username</label>
            <input name="username" value={form.username} onChange={handle} required autoComplete="off"
              placeholder="e.g. john_doe" className={inp} />
          </div>
          <div>
            <label className="block text-gray-700 text-xs font-semibold uppercase tracking-wider mb-1.5">Default Registration Role</label>
            <select name="role" value={form.role} onChange={handle}
              className="w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-300 text-gray-900 text-sm focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-600/10 transition">
              <option value="VIEWER">VIEWER</option>
            </select>
            <p className="text-gray-500 text-xs mt-1.5 bg-slate-50 p-2.5 rounded border border-slate-100">
              ⚠️ Public sign-up defaults strictly to **VIEWER**. System access elevates once verified by network administration.
            </p>
          </div>
          <div>
            <label className="block text-gray-700 text-xs font-semibold uppercase tracking-wider mb-1.5">Password</label>
            <div className="relative">
              <input name="password" type={showPwd ? 'text' : 'password'} value={form.password} onChange={handle} required
                placeholder="Minimum 6 characters" className={`${inp} pr-10`} />
              <button type="button" tabIndex={-1} onClick={() => setShowPwd(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-600 transition">
                {showPwd
                  ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                  : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                }
              </button>
            </div>
          </div>
          <div>
            <label className="block text-gray-700 text-xs font-semibold uppercase tracking-wider mb-1.5">Confirm Password</label>
            <div className="relative">
              <input name="confirmPassword" type={showConfirm ? 'text' : 'password'} value={form.confirmPassword} onChange={handle} required
                placeholder="Verify password credentials" className={`${inp} pr-10`} />
              <button type="button" tabIndex={-1} onClick={() => setShowConfirm(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-600 transition">
                {showConfirm
                  ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                  : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                }
              </button>
            </div>
          </div>
          <div className="flex gap-3 pt-3">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-sm font-bold tracking-wide transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-md shadow-orange-600/10">
              {loading && <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>}
              {loading ? 'Processing…' : 'Register'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showRegister, setShowRegister] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await apiClient.post(`${PATHS.AUTH}/login`, form)
      const { token, username, role, ...rest } = res.data
      login(token, { name: username, username, role, ...rest })
      navigate(homeRouteForRole(role), { replace: true })
    } catch (err: any) {
      const msg =
        err.response?.data?.message ??
        err.response?.data ??
        'Invalid credentials. Please try again.'
      setError(typeof msg === 'string' ? msg : 'Invalid credentials. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-gray-50 font-sans">
      {showRegister && <RegisterModal onClose={() => setShowRegister(false)} />}

      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-950 relative overflow-hidden flex-col justify-between p-16"
        style={{ background: 'linear-gradient(135deg, #4D148C 0%, #2A085C 100%)' }}>

        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'linear-gradient(45deg, transparent 45%, #FF6200 48%, #FF6200 52%, transparent 55%)', backgroundSize: '60px 60px' }} />
        <div className="absolute -right-10 top-0 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl" />
        <div className="absolute -left-10 bottom-0 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-orange-500 shadow-lg text-white font-black text-xl">
            SL
          </div>
          <div>
            <span className="text-white text-2xl font-black tracking-tight">Smart<span className="text-orange-400">Logix</span></span>
            <div className="text-[10px] text-purple-200 tracking-widest uppercase font-bold">Enterprise Hub</div>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-md">
          <h1 className="text-white text-4xl font-extrabold tracking-tight leading-tight mb-4">
            Unified Control For Global Fleet Operations.
          </h1>
          <p className="text-purple-100 text-base leading-relaxed mb-8">
            Manage dispatch parameters, dynamic linehaul assignments, warehouse fulfillment streams, and final-mile capture metrics instantly.
          </p>

          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'On-time Performance', value: '98.4%', labelColor: 'text-purple-200' },
              { label: 'Optimized Routes', value: '50K+', labelColor: 'text-purple-200' },
              { label: 'Network SLA', value: '99.9%', labelColor: 'text-purple-200' },
            ].map(s => (
              <div key={s.label} className="bg-white/5 border border-white/10 rounded-xl p-4 transition-all duration-200 hover:border-white/20">
                <p className="text-white text-xl font-black tracking-tight">{s.value}</p>
                <p className={`${s.labelColor} text-[11px] font-medium mt-1 leading-tight uppercase tracking-wider`}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap gap-x-4 gap-y-2 border-t border-white/10 pt-6">
          {['Linehaul Routing', 'E-WAY Validation', 'API Aggregation', 'POD Reconciliation'].map(f => (
            <span key={f} className="text-xs font-semibold text-purple-200 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-400 inline-block" />
              {f}
            </span>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm bg-white p-8 sm:p-10 rounded-2xl border border-gray-200 shadow-xl shadow-slate-100">

          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-orange-500 text-white font-black text-md">
              SL
            </div>
            <span className="text-slate-900 text-xl font-black tracking-tight">Smart<span className="text-orange-600">Logix</span></span>
          </div>

          <div className="mb-6">
            <h2 className="text-gray-900 text-2xl font-bold tracking-tight">Welcome back</h2>
            <p className="text-gray-500 text-sm mt-1">Sign in to your account</p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-medium animate-shake">
              <svg className="w-4 h-4 mt-0.5 shrink-0 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4.5">
            <div>
              <label className="block text-gray-700 text-xs font-bold uppercase tracking-wider mb-1.5">Username</label>
              <input
                name="username"
                value={form.username}
                onChange={handleChange}
                required
                autoComplete="username"
                autoFocus
                className="w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-300 text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-600/10 transition"
                placeholder="Enter your username"
              />
            </div>
            <div className='mt-5'>
              <label className="block text-gray-700 text-xs font-bold uppercase tracking-wider mb-1.5">Password</label>
              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={handleChange}
                  required
                  autoComplete="current-password"
                  className="w-full px-4 py-2.5 pr-11 rounded-lg bg-gray-50 border border-gray-300 text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-600/10 transition"
                  placeholder="••••••••"
                />
                <button type="button" tabIndex={-1} onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-600 transition">
                  {showPassword
                    ? <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                    : <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  }
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-purple-900 hover:bg-purple-800 text-white font-bold text-sm tracking-wide transition disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-purple-900/10 mt-4 flex items-center justify-center gap-2"
            >
              {loading && (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 pt-4 text-center border-t border-gray-100">
            <span className="text-gray-500 text-xs">New to the app? </span>
            <button
              type="button"
              onClick={() => setShowRegister(true)}
              className="text-orange-600 hover:text-orange-500 text-xs font-bold transition hover:underline"
            >
              Register
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
