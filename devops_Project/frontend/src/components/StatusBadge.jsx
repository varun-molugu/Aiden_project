const styles = {
  // Ticket status
  'Pending Approval': 'bg-yellow-500/15 text-yellow-300 border border-yellow-500/30',
  'Approved':         'bg-blue-500/15   text-blue-300   border border-blue-500/30',
  'Assigned':         'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30',
  'In Progress':      'bg-orange-500/15 text-orange-300 border border-orange-500/30',
  'Resolved':         'bg-green-500/15  text-green-300  border border-green-500/30',
  'Rejected':         'bg-red-500/15    text-red-300    border border-red-500/30',
  // Approval status
  'Pending':          'bg-yellow-500/15 text-yellow-300 border border-yellow-500/30',
  // SLA
  'ACTIVE':           'bg-green-500/15  text-green-300  border border-green-500/30',
  'MET':              'bg-green-500/15  text-green-300  border border-green-500/30',
  'BREACHED':         'bg-red-500/15    text-red-400    border border-red-500/30',
  // Priority
  'Low':              'bg-slate-500/20  text-slate-300  border border-slate-600',
  'Medium':           'bg-yellow-500/15 text-yellow-300 border border-yellow-500/30',
  'High':             'bg-red-500/15    text-red-300    border border-red-500/30',
  // Category
  'Infrastructure':   'bg-purple-500/15 text-purple-300 border border-purple-500/30',
  'Application':      'bg-cyan-500/15   text-cyan-300   border border-cyan-500/30',
}

export default function StatusBadge({ value }) {
  if (!value) return <span className="text-slate-500 text-xs">—</span>
  const cls = styles[value] ?? 'bg-slate-700/50 text-slate-300 border border-slate-600'
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${cls}`}>
      {value}
    </span>
  )
}
