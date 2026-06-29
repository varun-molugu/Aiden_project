import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { MdBugReport, MdEmail, MdLock, MdPerson, MdAdminPanelSettings, MdVisibility, MdVisibilityOff } from 'react-icons/md'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const PORTALS = {
  user: {
    label: 'User Portal',
    icon: MdPerson,
    accent: 'indigo',
    description: 'Submit and track incidents',
    ring: 'focus:ring-indigo-500',
    btn: 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/20',
    tab: 'bg-indigo-600 text-white',
    tabInactive: 'text-slate-400 hover:text-white hover:bg-slate-800',
    border: 'border-indigo-500/40',
    glow: 'bg-indigo-600/10',
  },
  admin: {
    label: 'Admin Portal',
    icon: MdAdminPanelSettings,
    accent: 'purple',
    description: 'For Approvers & Engineers',
    ring: 'focus:ring-purple-500',
    btn: 'bg-purple-600 hover:bg-purple-500 shadow-purple-600/20',
    tab: 'bg-purple-600 text-white',
    tabInactive: 'text-slate-400 hover:text-white hover:bg-slate-800',
    border: 'border-purple-500/40',
    glow: 'bg-purple-600/10',
  },
}

export default function Login() {
  const [portal,   setPortal]   = useState('user')
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [showPass, setShowPass] = useState(false)
  const { login, logout } = useAuth()
  const navigate          = useNavigate()

  const p    = PORTALS[portal]
  const Icon = p.icon

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(email, password)

      const isAdmin = user.role === 'approver' || user.role === 'engineer'

      if (portal === 'admin' && !isAdmin) {
        logout()
        toast.error('Access denied — Admin Portal is for Approvers & Engineers only')
        setLoading(false)
        return
      }

      if (portal === 'user' && isAdmin) {
        logout()
        toast.error('Use the Admin Portal to sign in as ' + user.role)
        setLoading(false)
        return
      }

      navigate('/dashboard')
    } catch {
      toast.error('Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  const inputCls = `w-full bg-slate-800 border border-slate-700 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 ${p.ring} focus:border-transparent transition-all`

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className={`absolute -top-40 -left-40 h-96 w-96 rounded-full ${p.glow} blur-3xl transition-all duration-500`} />
      <div className={`absolute -bottom-40 -right-40 h-96 w-96 rounded-full ${p.glow} blur-3xl transition-all duration-500`} />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="h-16 w-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mb-4">
            <MdBugReport className="text-3xl text-indigo-400" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">DevOps IMS</h1>
          <p className="text-slate-500 mt-1 text-sm">Incident Management System</p>
        </div>

        {/* Portal toggle */}
        <div className="flex rounded-xl bg-slate-900 border border-slate-800 p-1 mb-5 gap-1">
          {Object.entries(PORTALS).map(([key, cfg]) => {
            const TabIcon = cfg.icon
            return (
              <button
                key={key}
                onClick={() => setPortal(key)}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  portal === key ? cfg.tab : cfg.tabInactive
                }`}
              >
                <TabIcon className="text-lg" />
                {cfg.label}
              </button>
            )
          })}
        </div>

        {/* Card */}
        <div className={`bg-slate-900 border rounded-2xl p-8 shadow-2xl transition-all duration-300 ${p.border}`}>
          <div className="flex items-center gap-3 mb-6">
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${
              portal === 'admin' ? 'bg-purple-600/20' : 'bg-indigo-600/20'
            }`}>
              <Icon className={`text-xl ${portal === 'admin' ? 'text-purple-400' : 'text-indigo-400'}`} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">{p.label}</h2>
              <p className="text-xs text-slate-500">{p.description}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <MdEmail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-lg" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoFocus
                  className={inputCls}
                  placeholder="you@company.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <MdLock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-lg" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  className={inputCls}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  {showPass ? <MdVisibilityOff className="text-lg" /> : <MdVisibility className="text-lg" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full mt-2 ${p.btn} disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-2.5 rounded-lg transition-colors shadow-lg`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Signing in…
                </span>
              ) : `Sign in to ${p.label}`}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
              Sign up
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-slate-600 mt-4">
          {portal === 'user'
            ? 'User accounts can submit and monitor tickets'
            : 'Approvers can approve tickets · Engineers can resolve them'}
        </p>
      </div>
    </div>
  )
}
