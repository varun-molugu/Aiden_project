import { useEffect, useState } from 'react'
import { dashboardService } from '../services/api'
import DashboardCard from '../components/DashboardCard'
import Loader from '../components/Loader'
import {
  MdConfirmationNumber, MdHourglassTop, MdCheckCircle,
  MdAutorenew, MdDone, MdCancel, MdWarning, MdTimer,
  MdRefresh,
} from 'react-icons/md'

export default function Dashboard() {
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchStats = () => {
    setLoading(true)
    dashboardService.get()
      .then(r => setStats(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchStats() }, [])

  if (loading) return <Loader />

  const s = stats ?? {}

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 mt-1 text-sm">Real-time incident overview</p>
        </div>
        <button
          onClick={fetchStats}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg transition-colors"
        >
          <MdRefresh className="text-base" />
          Refresh
        </button>
      </div>

      {/* Ticket overview */}
      <section>
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
          Ticket Overview
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
          <DashboardCard title="Total Tickets"    value={s.total_tickets}    icon={MdConfirmationNumber} color="text-indigo-400" />
          <DashboardCard title="Pending Approval" value={s.pending_approval} icon={MdHourglassTop}       color="text-yellow-400" />
          <DashboardCard title="Approved"         value={s.approved}         icon={MdCheckCircle}        color="text-blue-400"   />
          <DashboardCard title="In Progress"      value={s.in_progress}      icon={MdAutorenew}          color="text-orange-400" />
          <DashboardCard title="Resolved"         value={s.resolved}         icon={MdDone}               color="text-green-400"  />
        </div>
      </section>

      {/* SLA overview */}
      <section>
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
          SLA Status
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <DashboardCard
            title="Response SLA Breached"
            value={s.response_sla_breached}
            icon={MdWarning}
            color="text-red-400"
            subtitle="No acknowledgment past deadline"
          />
          <DashboardCard
            title="Resolution SLA Breached"
            value={s.resolution_sla_breached}
            icon={MdTimer}
            color="text-red-400"
            subtitle="Unresolved past deadline"
          />
          <DashboardCard
            title="Response SLA Active"
            value={Math.max(0, (s.total_tickets ?? 0) - (s.resolved ?? 0) - (s.response_sla_breached ?? 0))}
            icon={MdCheckCircle}
            color="text-green-400"
            subtitle="Within response window"
          />
          <DashboardCard
            title="Total Resolved"
            value={s.resolved}
            icon={MdDone}
            color="text-green-400"
            subtitle="Tickets closed successfully"
          />
        </div>
      </section>

      {/* Quick status strip */}
      {s.total_tickets > 0 && (
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
            Progress
          </h2>
          <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
            {[
              { val: s.resolved,         cls: 'bg-green-500'  },
              { val: s.in_progress,      cls: 'bg-orange-500' },
              { val: s.approved,         cls: 'bg-blue-500'   },
              { val: s.pending_approval, cls: 'bg-yellow-500' },
            ].map(({ val, cls }, i) => {
              const pct = ((val ?? 0) / s.total_tickets) * 100
              return pct > 0 ? (
                <div
                  key={i}
                  className={`${cls} rounded-sm transition-all`}
                  style={{ width: `${pct}%` }}
                />
              ) : null
            })}
          </div>
          <div className="flex gap-4 mt-3 flex-wrap">
            {[
              { label: 'Resolved',    val: s.resolved,         cls: 'bg-green-500'  },
              { label: 'In Progress', val: s.in_progress,      cls: 'bg-orange-500' },
              { label: 'Approved',    val: s.approved,         cls: 'bg-blue-500'   },
              { label: 'Pending',     val: s.pending_approval, cls: 'bg-yellow-500' },
            ].map(({ label, val, cls }) => (
              <div key={label} className="flex items-center gap-1.5 text-xs text-slate-400">
                <span className={`h-2 w-2 rounded-full ${cls}`} />
                {label} ({val ?? 0})
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
