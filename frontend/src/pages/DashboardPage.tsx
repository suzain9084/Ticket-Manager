import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowUpRight, CheckCircle2, Clock3, Inbox, ShieldAlert, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { PriorityBadge, StatusBadge } from '../components/Badges'
import { api } from '../lib/api'
import { errorMessage, useAuth } from '../lib/auth'
import { personName, relativeTime, ticketId } from '../lib/format'
import { ticketPriorities, ticketStatuses, type Ticket, type TicketStats } from '../lib/types'

const emptyStats: TicketStats = {
  total: 0,
  unassigned: 0,
  byStatus: { open: 0, in_progress: 0, resolved: 0, closed: 0 },
  byPriority: { low: 0, medium: 0, high: 0, urgent: 0 },
  categories: [],
}

export function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState<TicketStats>(emptyStats)
  const [recent, setRecent] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.ticketStats(), api.listTickets({ page: 1, limit: 5 })])
      .then(([statsResult, listResult]) => {
        setStats(statsResult.stats)
        setRecent(listResult.tickets)
      })
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'All tickets', value: stats.total, icon: Inbox },
    { label: 'Open', value: stats.byStatus.open, icon: Clock3 },
    { label: 'In progress', value: stats.byStatus.in_progress, icon: ArrowUpRight },
    { label: 'Resolved', value: stats.byStatus.resolved, icon: CheckCircle2 },
    { label: 'Urgent', value: stats.byPriority.urgent, icon: ShieldAlert },
    { label: 'Unassigned', value: stats.unassigned, icon: UserRound },
  ]

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-black/8 bg-white/70 p-6 shadow-xl shadow-teal-950/5 backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700 dark:text-teal-300">
          {user?.role === 'agent' ? 'Queue overview' : 'Your requests'}
        </p>
        <h1 className="font-display mt-2 text-4xl tracking-tight">Good to see you, {user?.name}.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-black/60 dark:text-white/60">
          {user?.role === 'agent'
            ? 'Review the full queue, assign owners, and keep urgent work moving.'
            : 'Track every request you opened and jump back in when something changes.'}
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card, index) => (
          <motion.article
            key={card.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="rounded-[1.6rem] border border-black/8 bg-white/70 p-5 dark:border-white/10 dark:bg-white/5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-black/55 dark:text-white/55">{card.label}</p>
              <card.icon size={18} className="text-teal-700 dark:text-teal-300" />
            </div>
            <p className="mt-4 font-display text-4xl">{loading ? '—' : card.value}</p>
          </motion.article>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-[2rem] border border-black/8 bg-white/70 p-6 dark:border-white/10 dark:bg-white/5">
          <h2 className="font-display text-2xl">By status</h2>
          <div className="mt-5 space-y-3">
            {ticketStatuses.map((status) => {
              const value = stats.byStatus[status]
              const width = stats.total ? Math.round((value / stats.total) * 100) : 0
              return (
                <div key={status}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="capitalize">{status.replace('_', ' ')}</span>
                    <span className="font-semibold">{loading ? '—' : value}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-black/8 dark:bg-white/10">
                    <div className="h-full rounded-full bg-teal-600 dark:bg-teal-400" style={{ width: `${width}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </article>
        <article className="rounded-[2rem] border border-black/8 bg-white/70 p-6 dark:border-white/10 dark:bg-white/5">
          <h2 className="font-display text-2xl">By priority</h2>
          <div className="mt-5 space-y-3">
            {ticketPriorities.map((priority) => {
              const value = stats.byPriority[priority]
              const width = stats.total ? Math.round((value / stats.total) * 100) : 0
              return (
                <div key={priority}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="capitalize">{priority}</span>
                    <span className="font-semibold">{loading ? '—' : value}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-black/8 dark:bg-white/10">
                    <div className="h-full rounded-full bg-amber-500" style={{ width: `${width}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </article>
      </section>

      <section className="rounded-[2rem] border border-black/8 bg-white/70 p-6 dark:border-white/10 dark:bg-white/5">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-2xl">Recent tickets</h2>
          <Link to="/tickets" className="text-sm font-semibold text-teal-800 dark:text-teal-300">
            View all
          </Link>
        </div>
        <div className="space-y-3">
          {recent.length === 0 && !loading ? (
            <p className="rounded-2xl bg-black/4 px-4 py-8 text-center text-sm text-black/55 dark:bg-white/5 dark:text-white/55">
              No tickets yet. Open the first one and the desk will light up.
            </p>
          ) : null}
          {recent.map((ticket, index) => (
            <motion.div
              key={ticketId(ticket)}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.04 }}
            >
              <Link
                to={`/tickets/${ticketId(ticket)}`}
                className="flex flex-col gap-3 rounded-2xl border border-black/6 bg-white/70 px-4 py-4 transition hover:-translate-y-0.5 hover:border-teal-500/30 dark:border-white/8 dark:bg-white/4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold">{ticket.title}</p>
                  <p className="mt-1 text-sm text-black/50 dark:text-white/50">
                    {ticket.category} · {personName(ticket.createdBy)} · {relativeTime(ticket.updatedAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  )
}
