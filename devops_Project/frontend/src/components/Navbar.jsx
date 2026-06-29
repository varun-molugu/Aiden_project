import { MdNotifications, MdPerson } from 'react-icons/md'
import { useAuth } from '../context/AuthContext'

const roleStyle = {
  approver: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
  engineer: 'bg-teal-500/20   text-teal-300   border border-teal-500/30',
  user:     'bg-blue-500/20   text-blue-300   border border-blue-500/30',
}

export default function Navbar() {
  const { user } = useAuth()

  return (
    <header className="h-16 shrink-0 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6">
      <p className="text-slate-500 text-sm">
        Welcome back, <span className="text-white font-medium">{user?.name}</span>
      </p>

      <div className="flex items-center gap-4">
        <button className="relative p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
          <MdNotifications className="text-xl" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-indigo-500" />
        </button>

        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center shrink-0">
            <MdPerson className="text-white" />
          </div>
          <div className="text-sm leading-tight">
            <p className="font-semibold text-white">{user?.name}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${roleStyle[user?.role] ?? 'bg-slate-700 text-slate-300'}`}>
              {user?.role}
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}
