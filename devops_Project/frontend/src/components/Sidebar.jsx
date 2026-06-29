import { NavLink, useNavigate } from 'react-router-dom'
import {
  MdDashboard, MdAdd, MdList, MdLogout, MdBugReport,
} from 'react-icons/md'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/dashboard',     icon: MdDashboard, label: 'Dashboard'     },
  { to: '/create-ticket', icon: MdAdd,       label: 'Create Ticket' },
  { to: '/tickets',       icon: MdList,      label: 'Tickets'       },
]

export default function Sidebar() {
  const { logout } = useAuth()
  const navigate   = useNavigate()

  return (
    <aside className="w-64 shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col">
      {/* Brand */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-800">
        <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center">
          <MdBugReport className="text-white text-lg" />
        </div>
        <span className="font-bold text-base tracking-tight text-white">DevOps IMS</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Icon className="text-xl shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 py-4 border-t border-slate-800">
        <button
          onClick={() => { logout(); navigate('/login') }}
          className="flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:bg-red-900/30 hover:text-red-400 transition-colors"
        >
          <MdLogout className="text-xl" />
          Logout
        </button>
      </div>
    </aside>
  )
}
