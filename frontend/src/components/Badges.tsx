import type { TicketPriority, TicketStatus } from '../lib/types'
import { formatPriority, formatStatus } from '../lib/format'

const statusStyles: Record<TicketStatus, string> = {
  open: 'bg-sky-500/12 text-sky-700 ring-sky-500/20 dark:text-sky-300',
  in_progress: 'bg-amber-500/12 text-amber-800 ring-amber-500/20 dark:text-amber-300',
  resolved: 'bg-emerald-500/12 text-emerald-800 ring-emerald-500/20 dark:text-emerald-300',
  closed: 'bg-zinc-500/12 text-zinc-700 ring-zinc-500/20 dark:text-zinc-300',
}

const priorityStyles: Record<TicketPriority, string> = {
  low: 'bg-teal-500/12 text-teal-800 ring-teal-500/20 dark:text-teal-300',
  medium: 'bg-indigo-500/12 text-indigo-800 ring-indigo-500/20 dark:text-indigo-300',
  high: 'bg-orange-500/12 text-orange-800 ring-orange-500/20 dark:text-orange-300',
  urgent: 'bg-rose-500/12 text-rose-800 ring-rose-500/20 dark:text-rose-300',
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ring-1 ${statusStyles[status]}`}
    >
      {formatStatus(status)}
    </span>
  )
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ring-1 ${priorityStyles[priority]}`}
    >
      {formatPriority(priority)}
    </span>
  )
}
