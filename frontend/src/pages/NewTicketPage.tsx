import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { TicketForm } from '../components/TicketForm'
import { api } from '../lib/api'
import { errorMessage, useAuth } from '../lib/auth'
import { ticketId } from '../lib/format'
import type { TicketInput } from '../lib/types'

export function NewTicketPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(values: TicketInput) {
    setSubmitting(true)
    try {
      const { ticket } = await api.createTicket({
        title: values.title,
        description: values.description,
        category: values.category,
        priority: values.priority,
      })
      toast.success('Ticket created')
      navigate(`/tickets/${ticketId(ticket)}`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl rounded-[2rem] border border-black/8 bg-white/75 p-6 shadow-xl shadow-teal-950/5 dark:border-white/10 dark:bg-white/5">
      <h1 className="font-display text-4xl">Open a ticket</h1>
      <p className="mt-2 mb-6 text-sm text-black/55 dark:text-white/55">
        Give the desk enough detail to start without a follow-up.
      </p>
      <TicketForm
        isAgent={user?.role === 'agent'}
        submitting={submitting}
        submitLabel="Create ticket"
        onSubmit={handleSubmit}
      />
    </div>
  )
}
