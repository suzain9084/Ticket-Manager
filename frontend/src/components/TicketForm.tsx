import { useState, type FormEvent } from 'react'
import { ticketPriorities, ticketStatuses, type PublicUser, type Ticket, type TicketInput, type TicketPriority, type TicketStatus } from '../lib/types'
import { personId } from '../lib/format'

interface TicketFormProps {
  initial?: Ticket
  users?: PublicUser[]
  isAgent: boolean
  submitting: boolean
  submitLabel: string
  onSubmit: (values: TicketInput) => Promise<void>
}

export function TicketForm({
  initial,
  users = [],
  isAgent,
  submitting,
  submitLabel,
  onSubmit,
}: TicketFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [category, setCategory] = useState(initial?.category ?? 'General')
  const [priority, setPriority] = useState<TicketPriority>(initial?.priority ?? 'medium')
  const [status, setStatus] = useState<TicketStatus>(initial?.status ?? 'open')
  const [assignedTo, setAssignedTo] = useState(personId(initial?.assignedTo) ?? '')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    await onSubmit({
      title,
      description,
      category,
      priority,
      status,
      ...(isAgent ? { assignedTo: assignedTo || null } : {}),
    })
  }

  const fieldClass =
    'w-full rounded-2xl border border-black/8 bg-white/80 px-4 py-3 text-sm outline-none transition focus:border-teal-500/60 focus:ring-4 focus:ring-teal-500/10 dark:border-white/10 dark:bg-white/5 dark:text-teal-50'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block space-y-2">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-black/50 dark:text-white/50">
          Title
        </span>
        <input
          className={fieldClass}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={200}
          required
          placeholder="VPN drops every afternoon"
        />
      </label>

      <label className="block space-y-2">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-black/50 dark:text-white/50">
          Description
        </span>
        <textarea
          className={`${fieldClass} min-h-36 resize-y`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={10000}
          required
          placeholder="What happened, who is affected, and what you already tried."
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-black/50 dark:text-white/50">
            Category
          </span>
          <input
            className={fieldClass}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            maxLength={100}
            required
          />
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
      </div>

      {initial ? (
        <div className="grid gap-4 sm:grid-cols-2">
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
          {isAgent ? (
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
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} (@{user.username})
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center rounded-2xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-900/15 transition hover:bg-teal-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-teal-400 dark:text-teal-950 dark:hover:bg-teal-300"
      >
        {submitting ? 'Saving…' : submitLabel}
      </button>
    </form>
  )
}
