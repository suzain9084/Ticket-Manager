import type { Ticket, TicketPerson, TicketPriority, TicketStatus } from './types'

export function ticketId(ticket: Ticket): string {
  return ticket._id
}

export function personName(person: string | TicketPerson | null | undefined): string {
  if (!person) return 'Unassigned'
  if (typeof person === 'string') return person
  return person.name || person.username
}

export function personId(person: string | TicketPerson | null | undefined): string | null {
  if (!person) return null
  if (typeof person === 'string') return person
  return person.id ?? person._id ?? null
}

export function formatStatus(status: TicketStatus): string {
  return status.replace('_', ' ')
}

export function formatPriority(priority: TicketPriority): string {
  return priority
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function relativeTime(value: string): string {
  const delta = Date.now() - new Date(value).getTime()
  const minutes = Math.round(delta / 60000)
  if (Math.abs(minutes) < 1) return 'just now'
  if (Math.abs(minutes) < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  return `${days}d ago`
}
