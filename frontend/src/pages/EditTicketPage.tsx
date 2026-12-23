import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { TicketForm } from '../components/TicketForm'
import { api } from '../lib/api'
import { errorMessage, useAuth } from '../lib/auth'
import type { PublicUser, Ticket, TicketInput } from '../lib/types'

export function EditTicketPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [ticket, setTicket] = useState<Ticket | null>(null)
  const [users, setUsers] = useState<PublicUser[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!id) return
    api
      .getTicket(id)
      .then(({ ticket: next }) => setTicket(next))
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

  async function handleSubmit(values: TicketInput) {
    if (!id) return
    setSubmitting(true)
    try {
      await api.updateTicket(id, values)
      toast.success('Ticket updated')
      navigate(`/tickets/${id}`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || !ticket) {
    return <p className="text-sm text-black/50 dark:text-white/50">Loading ticket…</p>
  }

  return (
    <div className="mx-auto max-w-3xl rounded-[2rem] border border-black/8 bg-white/75 p-6 shadow-xl shadow-teal-950/5 dark:border-white/10 dark:bg-white/5">
      <Link to={`/tickets/${ticket._id}`} className="text-sm font-semibold text-teal-800 dark:text-teal-300">
        Back to ticket
      </Link>
      <h1 className="font-display mt-3 text-4xl">Edit ticket</h1>
      <p className="mt-2 mb-6 text-sm text-black/55 dark:text-white/55">
        Update the request details, then return to the timeline.
      </p>
      <TicketForm
        key={ticket.updatedAt}
        initial={ticket}
        users={users}
        isAgent={user?.role === 'agent'}
        submitting={submitting}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
      />
    </div>
  )
}
