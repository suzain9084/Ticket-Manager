import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  ArrowRightLeft,
  Flag,
  MessageSquare,
  Pencil,
  PlusCircle,
  UserRound,
} from 'lucide-react'
import { formatDate, personName, relativeTime } from '../lib/format'
import type { TicketActivity } from '../lib/types'

const icons = {
  created: PlusCircle,
  updated: Pencil,
  status_changed: ArrowRightLeft,
  priority_changed: Flag,
  assigned: UserRound,
  comment: MessageSquare,
}

export function ActivityTimeline({
  items,
  submitting,
  onComment,
}: {
  items: TicketActivity[]
  submitting: boolean
  onComment: (body: string) => Promise<void>
}) {
  const [body, setBody] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const value = body.trim()
    if (!value) return
    await onComment(value)
    setBody('')
  }

  return (
    <section className="rounded-[2rem] border border-black/8 bg-white/75 p-6 dark:border-white/10 dark:bg-white/5">
      <h2 className="font-display text-2xl">Comments & activity</h2>
      <p className="mt-2 text-sm text-black/55 dark:text-white/55">
        Follow every status change, assignment, and conversation on this ticket.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <textarea
          className="min-h-24 w-full rounded-2xl border border-black/8 bg-white/80 px-4 py-3 text-sm outline-none focus:border-teal-500/60 focus:ring-4 focus:ring-teal-500/10 dark:border-white/10 dark:bg-white/5"
          placeholder="Add a comment for the desk…"
          value={body}
          maxLength={2000}
          onChange={(event) => setBody(event.target.value)}
        />
        <button
          type="submit"
          disabled={submitting || !body.trim()}
          className="rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 dark:bg-teal-400 dark:text-teal-950"
        >
          {submitting ? 'Posting…' : 'Post comment'}
        </button>
      </form>

      <ol className="relative mt-8 space-y-5 border-l border-black/10 pl-6 dark:border-white/10">
        {items.length === 0 ? (
          <li className="text-sm text-black/50 dark:text-white/50">No activity yet.</li>
        ) : null}
        {items.map((item, index) => {
          const Icon = icons[item.type]
          return (
            <motion.li
              key={item._id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(index, 8) * 0.03 }}
              className="relative"
            >
              <span className="absolute -left-[2.05rem] grid h-8 w-8 place-items-center rounded-full bg-teal-700 text-white dark:bg-teal-400 dark:text-teal-950">
                <Icon size={14} />
              </span>
              <div className="rounded-2xl bg-black/4 px-4 py-3 dark:bg-white/5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{personName(item.actor)}</p>
                  <p className="text-xs text-black/45 dark:text-white/45" title={formatDate(item.createdAt)}>
                    {relativeTime(item.createdAt)}
                  </p>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-black/70 dark:text-white/70">
                  {item.message}
                </p>
              </div>
            </motion.li>
          )
        })}
      </ol>
    </section>
  )
}
