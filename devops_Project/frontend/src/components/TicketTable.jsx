import { useNavigate } from 'react-router-dom'
import { MdOpenInNew } from 'react-icons/md'
import StatusBadge from './StatusBadge'

const TH = ({ children }) => (
  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
    {children}
  </th>
)

export default function TicketTable({ tickets }) {
  const navigate = useNavigate()

  if (!tickets.length) {
    return (
      <div className="text-center py-20 text-slate-500">
        <p className="text-4xl mb-3">🎫</p>
        <p className="text-base font-medium">No tickets found</p>
        <p className="text-sm mt-1">Try adjusting your filters</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-800 bg-slate-800/40">
            <TH>ID</TH>
            <TH>Title</TH>
            <TH>Category</TH>
            <TH>Priority</TH>
            <TH>Status</TH>
            <TH>Assigned To</TH>
            <TH>Response SLA</TH>
            <TH>Resolution SLA</TH>
            <TH></TH>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {tickets.map(t => (
            <tr
              key={t.id}
              className="hover:bg-slate-800/40 transition-colors cursor-pointer"
              onClick={() => navigate(`/tickets/${t.id}`)}
            >
              <td className="px-4 py-3 text-slate-500 font-mono text-xs">#{t.id}</td>
              <td className="px-4 py-3 font-medium text-white max-w-[220px] truncate">{t.title}</td>
              <td className="px-4 py-3"><StatusBadge value={t.category} /></td>
              <td className="px-4 py-3"><StatusBadge value={t.priority} /></td>
              <td className="px-4 py-3"><StatusBadge value={t.status} /></td>
              <td className="px-4 py-3 text-slate-400 text-xs">{t.assigned_to ?? '—'}</td>
              <td className="px-4 py-3"><StatusBadge value={t.response_sla_status} /></td>
              <td className="px-4 py-3"><StatusBadge value={t.resolution_sla_status} /></td>
              <td className="px-4 py-3">
                <button
                  onClick={e => { e.stopPropagation(); navigate(`/tickets/${t.id}`) }}
                  className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-500 hover:text-white transition-colors"
                >
                  <MdOpenInNew className="text-base" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
