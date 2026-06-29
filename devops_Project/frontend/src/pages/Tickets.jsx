import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ticketService } from '../services/api'
import TicketTable from '../components/TicketTable'
import Loader from '../components/Loader'
import { MdSearch, MdAdd, MdRefresh } from 'react-icons/md'

const STATUSES   = ['All', 'Pending Approval', 'Approved', 'Assigned', 'In Progress', 'Resolved', 'Rejected']
const CATEGORIES = ['All', 'Infrastructure', 'Application']
const PRIORITIES = ['All', 'Low', 'Medium', 'High']

const Select = ({ value, onChange, options }) => (
  <select
    value={value}
    onChange={e => onChange(e.target.value)}
    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
  >
    {options.map(o => <option key={o}>{o}</option>)}
  </select>
)

export default function Tickets() {
  const [tickets,  setTickets]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [search,   setSearch]   = useState('')
  const [status,   setStatus]   = useState('All')
  const [category, setCategory] = useState('All')
  const [priority, setPriority] = useState('All')
  const navigate = useNavigate()

  const fetchTickets = () => {
    setLoading(true)
    ticketService.getAll()
      .then(r => setTickets(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchTickets() }, [])

  const filtered = tickets.filter(t => {
    const q = search.toLowerCase()
    return (
      (t.title.toLowerCase().includes(q) || String(t.id).includes(q)) &&
      (status   === 'All' || t.status   === status)   &&
      (category === 'All' || t.category === category) &&
      (priority === 'All' || t.priority === priority)
    )
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Tickets</h1>
          <p className="text-slate-400 mt-1 text-sm">
            {filtered.length} of {tickets.length} tickets
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchTickets}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <MdRefresh className="text-lg" />
          </button>
          <button
            onClick={() => navigate('/create-ticket')}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors shadow-lg shadow-indigo-600/20"
          >
            <MdAdd className="text-lg" />
            New Ticket
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-44">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-lg" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by title or ID…"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>
        <Select value={status}   onChange={setStatus}   options={STATUSES}   />
        <Select value={category} onChange={setCategory} options={CATEGORIES} />
        <Select value={priority} onChange={setPriority} options={PRIORITIES} />
        {(status !== 'All' || category !== 'All' || priority !== 'All' || search) && (
          <button
            onClick={() => { setSearch(''); setStatus('All'); setCategory('All'); setPriority('All') }}
            className="text-xs text-slate-500 hover:text-white transition-colors px-2 py-1"
          >
            Clear
          </button>
        )}
      </div>

      {loading ? <Loader /> : <TicketTable tickets={filtered} />}
    </div>
  )
}
