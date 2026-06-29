import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ticketService } from '../services/api'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import Loader from '../components/Loader'
import toast from 'react-hot-toast'
import { MdArrowBack, MdAccessTime, MdPerson, MdAssignmentInd } from 'react-icons/md'

const fmt = iso => iso ? new Date(iso + 'Z').toLocaleString(undefined, {
  year: 'numeric', month: 'short', day: 'numeric',
  hour: '2-digit', minute: '2-digit',
}) : '—'

function InfoRow({ label, children }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</span>
      <div className="text-sm text-slate-200">{children}</div>
    </div>
  )
}

function SLABox({ label, deadline, status }) {
  const breached = status === 'BREACHED'
  const met      = status === 'MET'
  return (
    <div className={`rounded-xl p-4 border ${
      breached ? 'bg-red-900/10 border-red-500/20'
      : met     ? 'bg-green-900/10 border-green-500/20'
      :           'bg-slate-800/40 border-slate-700'
    }`}>
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{label}</p>
      <p className="text-sm text-slate-300 mb-2.5">{fmt(deadline)}</p>
      <StatusBadge value={status} />
    </div>
  )
}

export default function TicketDetails() {
  const { id }    = useParams()
  const { user }  = useAuth()
  const navigate  = useNavigate()
  const [ticket,      setTicket]     = useState(null)
  const [loading,     setLoading]    = useState(true)
  const [acting,      setActing]     = useState(false)
  const [engineers,   setEngineers]  = useState([])
  const [selectedEng, setSelectedEng] = useState('')

  const fetchTicket = () => {
    setLoading(true)
    ticketService.getById(id)
      .then(r => setTicket(r.data))
      .catch(() => toast.error('Ticket not found'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchTicket() }, [id])

  useEffect(() => {
    if (user?.role === 'approver') {
      ticketService.getEngineers()
        .then(r => setEngineers(r.data))
        .catch(() => {})
    }
  }, [user])

  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      toast.success(msg)
      fetchTicket()
    } catch (err) {
      toast.error(err.response?.data?.detail ?? 'Action failed')
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loader />
  if (!ticket)  return <p className="text-slate-500 p-4">Ticket not found.</p>

  const isApprover = user?.role === 'approver'
  const isEngineer = user?.role === 'engineer'
  const canApprove = isApprover && ticket.approval_status === 'Pending'
  const canAssign  = isApprover && ['Approved', 'Assigned'].includes(ticket.status)
  const canStart   = isEngineer && ['Approved', 'Assigned'].includes(ticket.status)
  const canResolve = isEngineer && ticket.status === 'In Progress'

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <button
        onClick={() => navigate('/tickets')}
        className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-white transition-colors"
      >
        <MdArrowBack className="text-base" /> Back to Tickets
      </button>

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-mono text-slate-500 mb-1">Ticket #{ticket.id}</p>
          <h1 className="text-xl font-bold text-white leading-tight break-words">{ticket.title}</h1>
        </div>
        <div className="shrink-0">
          <StatusBadge value={ticket.status} />
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Description</p>
          <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{ticket.description}</p>
        </div>

        <hr className="border-slate-800" />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
          <InfoRow label="Category"><StatusBadge value={ticket.category} /></InfoRow>
          <InfoRow label="Priority"><StatusBadge value={ticket.priority} /></InfoRow>
          <InfoRow label="Approval Status"><StatusBadge value={ticket.approval_status} /></InfoRow>
          <InfoRow label="Assigned Engineer">
            <span className="flex items-center gap-1.5 text-slate-300">
              <MdPerson className="text-slate-500" />
              {ticket.assigned_to ?? 'Not assigned'}
            </span>
          </InfoRow>
          <InfoRow label="Created At">
            <span className="flex items-center gap-1.5 text-slate-300">
              <MdAccessTime className="text-slate-500" />
              {fmt(ticket.created_at)}
            </span>
          </InfoRow>
          {ticket.first_responded_at && (
            <InfoRow label="First Response">
              <span className="flex items-center gap-1.5 text-slate-300">
                <MdAccessTime className="text-slate-500" />
                {fmt(ticket.first_responded_at)}
              </span>
            </InfoRow>
          )}
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">SLA Status</h2>
        <div className="grid grid-cols-2 gap-4">
          <SLABox label="Response SLA"   deadline={ticket.response_sla_deadline}   status={ticket.response_sla_status} />
          <SLABox label="Resolution SLA" deadline={ticket.resolution_sla_deadline} status={ticket.resolution_sla_status} />
        </div>
      </div>

      {canApprove && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Approval Actions</h2>
          <p className="text-sm text-slate-400 mb-4">
            Review the ticket and approve or reject it. Approved tickets are auto-assigned to the relevant engineer.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => act(() => ticketService.approve(id), 'Ticket approved and assigned!')}
              disabled={acting}
              className="flex-1 bg-green-600 hover:bg-green-500 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition-colors"
            >
              {acting ? '…' : 'Approve'}
            </button>
            <button
              onClick={() => act(() => ticketService.reject(id), 'Ticket rejected')}
              disabled={acting}
              className="flex-1 bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition-colors"
            >
              {acting ? '…' : 'Reject'}
            </button>
          </div>
        </div>
      )}

      {canAssign && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
            <MdAssignmentInd className="text-base text-indigo-400" />
            Assign to Engineer
          </h2>
          {engineers.length === 0 ? (
            <p className="text-sm text-slate-500">No engineers registered yet.</p>
          ) : (
            <div className="flex gap-3">
              <select
                value={selectedEng}
                onChange={e => setSelectedEng(e.target.value)}
                className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">— Select engineer —</option>
                {engineers.map(eng => (
                  <option key={eng.id} value={eng.id}>{eng.name}</option>
                ))}
              </select>
              <button
                disabled={!selectedEng || acting}
                onClick={() => act(
                  () => ticketService.assign(id, Number(selectedEng)),
                  'Ticket assigned!'
                )}
                className="px-5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors"
              >
                {acting ? '…' : 'Assign'}
              </button>
            </div>
          )}
          {ticket.assigned_to && (
            <p className="mt-3 text-xs text-slate-500">
              Currently assigned to: <span className="text-slate-300">{ticket.assigned_to}</span>
            </p>
          )}
        </div>
      )}

      {(canStart || canResolve) && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Engineer Actions</h2>
          {canStart && (
            <>
              <p className="text-sm text-slate-400 mb-4">
                Start working on this ticket — status will change to <span className="text-orange-300">In Progress</span>.
              </p>
              <button
                onClick={() => act(() => ticketService.update(id, { status: 'In Progress' }), 'Work started!')}
                disabled={acting}
                className="w-full bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition-colors"
              >
                {acting ? '…' : 'Start Work'}
              </button>
            </>
          )}
          {canResolve && (
            <>
              <p className="text-sm text-slate-400 mb-4">
                Mark this ticket as resolved — SLA resolution clock will stop.
              </p>
              <button
                onClick={() => act(() => ticketService.update(id, { status: 'Resolved' }), 'Ticket resolved!')}
                disabled={acting}
                className="w-full bg-green-600 hover:bg-green-500 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition-colors"
              >
                {acting ? '…' : 'Mark Resolved'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
