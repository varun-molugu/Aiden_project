export default function DashboardCard({ title, value, icon: Icon, color, subtitle }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-start justify-between hover:border-slate-700 transition-all hover:shadow-lg hover:shadow-black/20">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">{title}</p>
        <p className={`text-3xl font-bold mt-2 ${color}`}>{value ?? '—'}</p>
        {subtitle && <p className="text-xs text-slate-600 mt-1.5 leading-tight">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`p-2.5 rounded-lg bg-slate-800 shrink-0 ml-3 ${color}`}>
          <Icon className="text-xl" />
        </div>
      )}
    </div>
  )
}
