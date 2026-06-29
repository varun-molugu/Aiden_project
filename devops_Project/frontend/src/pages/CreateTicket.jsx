import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ticketService } from '../services/api'
import toast from 'react-hot-toast'
import { MdArrowBack, MdSend } from 'react-icons/md'

const Field = ({ label, required, children }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
)

const inputCls = 'w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all'

export default function CreateTicket() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '', description: '', category: 'Infrastructure', priority: 'Medium',
  })
  const [loading, setLoading] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await ticketService.create(form)
      toast.success(`Ticket #${res.data.id} created successfully!`)
      navigate('/tickets')
    } catch (err) {
      toast.error(err.response?.data?.detail ?? 'Failed to create ticket')
    } finally {
      setLoading(false)
    }
  }

  const priorityInfo = {
    Low:    { label: 'Response ≤ 4 h  |  Resolution ≤ 24 h', color: 'text-slate-400' },
    Medium: { label: 'Response ≤ 1 h  |  Resolution ≤ 8 h',  color: 'text-yellow-400' },
    High:   { label: 'Response ≤ 15 m |  Resolution ≤ 1 h',  color: 'text-red-400' },
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate('/tickets')}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-white transition-colors mb-4"
        >
          <MdArrowBack /> Back
        </button>
        <h1 className="text-2xl font-bold text-white">Create Ticket</h1>
        <p className="text-slate-400 mt-1 text-sm">Submit a new incident or service request</p>
      </div>

      {/* Form card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field label="Title" required>
            <input
              value={form.title}
              onChange={e => set('title', e.target.value)}
              required
              className={inputCls}
              placeholder="e.g. Production server is not responding"
            />
          </Field>

          <Field label="Description" required>
            <textarea
              value={form.description}
              onChange={e => set('description', e.target.value)}
              required
              rows={5}
              className={`${inputCls} resize-none`}
              placeholder="Describe the incident in detail — what happened, when, and the impact..."
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Category" required>
              <select
                value={form.category}
                onChange={e => set('category', e.target.value)}
                className={inputCls}
              >
                <option value="Infrastructure">Infrastructure</option>
                <option value="Application">Application</option>
              </select>
            </Field>

            <Field label="Priority" required>
              <select
                value={form.priority}
                onChange={e => set('priority', e.target.value)}
                className={inputCls}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </Field>
          </div>

          {/* SLA hint */}
          <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/50 rounded-lg px-4 py-2.5">
            <span className="text-xs text-slate-500">SLA —</span>
            <span className={`text-xs font-medium ${priorityInfo[form.priority].color}`}>
              {priorityInfo[form.priority].label}
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-2.5 rounded-lg transition-colors shadow-lg shadow-indigo-600/20"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Submitting…
              </>
            ) : (
              <>
                <MdSend className="text-base" />
                Submit Ticket
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
