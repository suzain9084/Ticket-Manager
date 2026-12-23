import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Search } from 'lucide-react'
import { toast } from 'sonner'
import { PriorityBadge, StatusBadge } from '../components/Badges'
import { Pagination } from '../components/Pagination'
import { api } from '../lib/api'
import { errorMessage } from '../lib/auth'
import { personName, relativeTime, ticketId } from '../lib/format'
import {
  ticketPriorities,
  ticketStatuses,
  type Pagination as PaginationState,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from '../lib/types'

const emptyPagination: PaginationState = { page: 1, limit: 8, total: 0, totalPages: 0 }

export function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [pagination, setPagination] = useState<PaginationState>(emptyPagination)
  const [categories, setCategories] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [status, setStatus] = useState<'all' | TicketStatus>('all')
  const [priority, setPriority] = useState<'all' | TicketPriority>('all')
  const [category, setCategory] = useState('all')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    setPage(1)
  }, [debouncedQuery, status, priority, category])

  useEffect(() => {
    api
      .ticketStats()
      .then(({ stats }) => setCategories(stats.categories))
      .catch((error) => toast.error(errorMessage(error)))
  }, [])

  useEffect(() => {
    setLoading(true)
    api
      .listTickets({
        q: debouncedQuery,
        status,
        priority,
        category,
        page,
        limit: 8,
      })
      .then((result) => {
        setTickets(result.tickets)
        setPagination(result.pagination)
      })
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false))
  }, [debouncedQuery, status, priority, category, page])

  const fieldClass =
    'rounded-2xl border border-black/8 bg-white/80 px-4 py-3 text-sm outline-none dark:border-white/10 dark:bg-white/5'

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-4xl">Tickets</h1>
          <p className="mt-2 text-sm text-black/55 dark:text-white/55">
            Search, filter, and page through the queue from the gateway.
          </p>
        </div>
        <Link
          to="/tickets/new"
          className="inline-flex items-center justify-center rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white dark:bg-teal-400 dark:text-teal-950"
        >
          Create ticket
        </Link>
      </div>

      <div className="grid gap-3 rounded-[1.6rem] border border-black/8 bg-white/70 p-4 dark:border-white/10 dark:bg-white/5 md:grid-cols-2 xl:grid-cols-[1.4fr_160px_160px_180px]">
        <label className="relative md:col-span-2 xl:col-span-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-black/35 dark:text-white/35" />
          <input
            className={`${fieldClass} w-full pl-10`}
            placeholder="Search title, category, or details"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select
          className={fieldClass}
          value={status}
          onChange={(event) => setStatus(event.target.value as 'all' | TicketStatus)}
        >
          <option value="all">All statuses</option>
          {ticketStatuses.map((value) => (
            <option key={value} value={value}>
              {value.replace('_', ' ')}
            </option>
          ))}
        </select>
        <select
          className={fieldClass}
          value={priority}
          onChange={(event) => setPriority(event.target.value as 'all' | TicketPriority)}
        >
          <option value="all">All priorities</option>
          {ticketPriorities.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select
          className={fieldClass}
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="all">All categories</option>
          {categories.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-3">
        {loading ? <p className="text-sm text-black/50 dark:text-white/50">Loading tickets…</p> : null}
        {!loading && tickets.length === 0 ? (
          <p className="rounded-[1.6rem] border border-dashed border-black/10 px-4 py-12 text-center text-sm text-black/50 dark:border-white/10 dark:text-white/50">
            No tickets match these filters.
          </p>
        ) : null}
        {tickets.map((ticket, index) => (
          <motion.div
            key={ticketId(ticket)}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(index, 8) * 0.03 }}
          >
            <Link
              to={`/tickets/${ticketId(ticket)}`}
              className="block rounded-[1.6rem] border border-black/8 bg-white/75 p-5 transition hover:-translate-y-0.5 hover:border-teal-500/30 dark:border-white/10 dark:bg-white/5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-lg font-semibold">{ticket.title}</p>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-black/55 dark:text-white/55">
                    {ticket.description}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                </div>
              </div>
              <p className="mt-4 text-xs uppercase tracking-[0.14em] text-black/40 dark:text-white/40">
                {ticket.category} · {personName(ticket.assignedTo)} · {relativeTime(ticket.updatedAt)}
              </p>
            </Link>
          </motion.div>
        ))}
      </div>

      <Pagination pagination={pagination} onPageChange={setPage} />
    </div>
  )
}
