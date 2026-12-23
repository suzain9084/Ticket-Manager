import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ActivityTimeline } from '../components/ActivityTimeline'
import { PriorityBadge, StatusBadge } from '../components/Badges'
import { api } from '../lib/api'
import { errorMessage, useAuth } from '../lib/auth'
import { formatDate, personId, personName } from '../lib/format'
import {
  ticketPriorities,
  ticketStatuses,
  type PublicUser,
  type Ticket,
  type TicketActivity,
  type TicketPriority,
  type TicketStatus,
} from '../lib/types'

export function TicketDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [ticket, setTicket] = useState<Ticket | null>(null)
  const [activity, setActivity] = useState<TicketActivity[]>([])
  const [users, setUsers] = useState<PublicUser[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [commenting, setCommenting] = useState(false)
  const [status, setStatus] = useState<TicketStatus>('open')
  const [priority, setPriority] = useState<TicketPriority>('medium')
  const [assignedTo, setAssignedTo] = useState('')

  async function loadTicket(ticketId: string) {
    const [{ ticket: next }, activityResult] = await Promise.all([
      api.getTicket(ticketId),
      api.listActivity(ticketId),
    ])
    setTicket(next)
    setActivity(activityResult.activity)
    setStatus(next.status)
    setPriority(next.priority)
    setAssignedTo(personId(next.assignedTo) ?? '')
  }

  useEffect(() => {
    if (!id) return
    setLoading(true)
    loadTicket(id)
      .catch((error) => {
        toast.error(errorMessage(error))
        navigate('/tickets')
      })
      .finally(() => setLoading(false))
  }, [id, navigate])

  useEffect(() => {
    if (user?.role !== 'agent') return
    api
      .listUsers()
      .then(({ users: next }) => setUsers(next))
      .catch((error) => toast.error(errorMessage(error)))
  }, [user?.role])

  async function handleManage() {
    if (!id) return
    setSaving(true)
    try {
      const { ticket: next } = await api.updateTicket(id, {
        status,
        priority,
        ...(user?.role === 'agent' ? { assignedTo: assignedTo || null } : {}),
      })
      setTicket(next)
      const activityResult = await api.listActivity(id)
      setActivity(activityResult.activity)
      toast.success('Ticket updated')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleComment(body: string) {
    if (!id) return
    setCommenting(true)
    try {
      await api.addComment(id, body)
      const activityResult = await api.listActivity(id)
      setActivity(activityResult.activity)
      toast.success('Comment posted')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setCommenting(false)
    }
  }

  async function handleDelete() {
    if (!id || !window.confirm('Delete this ticket? This cannot be undone.')) return
    try {
      await api.deleteTicket(id)
      toast.success('Ticket deleted')
      navigate('/tickets')
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  if (loading || !ticket) {
    return <p className="text-sm text-black/50 dark:text-white/50">Loading ticket…</p>
  }

  const fieldClass =
    'w-full rounded-2xl border border-black/8 bg-white/80 px-4 py-3 text-sm outline-none dark:border-white/10 dark:bg-white/5'

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-[2rem] border border-black/8 bg-white/75 p-6 dark:border-white/10 dark:bg-white/5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/tickets" className="text-sm font-semibold text-teal-800 dark:text-teal-300">
              Back to tickets
            </Link>
            <Link
              to={`/tickets/${ticket._id}/edit`}
              className="rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white dark:bg-teal-400 dark:text-teal-950"
            >
              Edit ticket
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
          <h1 className="font-display mt-4 text-4xl tracking-tight">{ticket.title}</h1>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-black/70 dark:text-white/70">
            {ticket.description}
          </p>
          <dl className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              ['Category', ticket.category],
              ['Opened by', personName(ticket.createdBy)],
              ['Assignee', personName(ticket.assignedTo)],
              ['Created', formatDate(ticket.createdAt)],
              ['Updated', formatDate(ticket.updatedAt)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-black/4 px-4 py-3 dark:bg-white/5">
                <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-black/40 dark:text-white/40">
                  {label}
                </dt>
                <dd className="mt-1 text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={handleDelete}
            className="mt-6 text-sm font-semibold text-rose-700 dark:text-rose-300"
          >
            Delete ticket
          </button>
        </section>

        <section className="rounded-[2rem] border border-black/8 bg-white/75 p-6 dark:border-white/10 dark:bg-white/5">
          <h2 className="font-display text-2xl">Manage ticket</h2>
          <p className="mt-2 mb-5 text-sm text-black/55 dark:text-white/55">
            {user?.role === 'agent'
              ? 'Update status, priority, and assignment without leaving the timeline.'
              : 'Update status and priority for tickets you opened.'}
          </p>
          <div className="space-y-4">
            <label className="block space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-black/50 dark:text-white/50">
                Status
              </span>
              <select
                className={fieldClass}
                value={status}
                onChange={(event) => setStatus(event.target.value as TicketStatus)}
              >
                {ticketStatuses.map((value) => (
                  <option key={value} value={value}>
                    {value.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-black/50 dark:text-white/50">
                Priority
              </span>
              <select
                className={fieldClass}
                value={priority}
                onChange={(event) => setPriority(event.target.value as TicketPriority)}
              >
                {ticketPriorities.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            {user?.role === 'agent' ? (
              <label className="block space-y-2">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-black/50 dark:text-white/50">
                  Assignee
                </span>
                <select
                  className={fieldClass}
                  value={assignedTo}
                  onChange={(event) => setAssignedTo(event.target.value)}
                >
                  <option value="">Unassigned</option>
                  {users.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name} (@{entry.username})
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <button
              type="button"
              onClick={handleManage}
              disabled={saving}
              className="inline-flex w-full items-center justify-center rounded-2xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60 dark:bg-teal-400 dark:text-teal-950"
            >
              {saving ? 'Saving…' : 'Save management changes'}
            </button>
          </div>
        </section>
      </div>

      <ActivityTimeline items={activity} submitting={commenting} onComment={handleComment} />
    </div>
  )
}
