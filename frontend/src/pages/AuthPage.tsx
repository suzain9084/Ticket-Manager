import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { ThemeToggle } from '../components/ThemeToggle'
import { errorMessage, useAuth } from '../lib/auth'
import type { UserRole } from '../lib/types'

export function AuthPage() {
  const { user, login, register } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [role, setRole] = useState<UserRole>('user')
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login(username, password)
      } else {
        await register(name, username, password, role)
      }
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  const fieldClass =
    'w-full rounded-2xl border border-black/8 bg-white/80 px-4 py-3 text-sm outline-none transition focus:border-teal-500/60 focus:ring-4 focus:ring-teal-500/10 dark:border-white/10 dark:bg-white/5'

  return (
    <div className="relative min-h-svh overflow-hidden bg-[#f4f1ea] text-ink dark:bg-[#071311] dark:text-teal-50">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-teal-400/25 blur-3xl" />
        <div className="absolute right-0 top-40 h-80 w-80 rounded-full bg-amber-300/20 blur-3xl dark:bg-teal-700/20" />
        <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-emerald-300/20 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-svh max-w-6xl flex-col px-5 py-6 lg:flex-row lg:items-center lg:gap-16">
        <div className="mb-8 flex items-center justify-between lg:hidden">
          <p className="font-display text-2xl">Lumen Desk</p>
          <ThemeToggle />
        </div>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex-1"
        >
          <div className="mb-8 hidden items-center justify-between lg:flex">
            <p className="inline-flex items-center gap-2 rounded-full border border-black/8 bg-white/60 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] dark:border-white/10 dark:bg-white/5">
              <Sparkles size={14} />
              Support, refined
            </p>
            <ThemeToggle />
          </div>
          <h1 className="font-display max-w-xl text-5xl leading-[1.05] tracking-tight sm:text-6xl">
            Every ticket, in a calmer light.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-black/65 dark:text-white/65">
            Sign in to open, track, and resolve requests. The desk talks only to the API gateway,
            so your workspace stays on one secure front door.
          </p>
          <div className="mt-10 grid max-w-lg gap-3 sm:grid-cols-3">
            {[
              ['01', 'Capture', 'Open a ticket in seconds'],
              ['02', 'Route', 'Priority and ownership stay visible'],
              ['03', 'Close', 'Resolve with a clear history'],
            ].map(([step, title, copy]) => (
              <div
                key={step}
                className="rounded-3xl border border-black/8 bg-white/55 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
              >
                <p className="text-xs font-bold tracking-[0.2em] text-teal-700 dark:text-teal-300">{step}</p>
                <p className="mt-2 font-semibold">{title}</p>
                <p className="mt-1 text-sm text-black/55 dark:text-white/55">{copy}</p>
              </div>
            ))}
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="w-full max-w-md rounded-[2rem] border border-black/8 bg-white/80 p-6 shadow-2xl shadow-teal-950/10 backdrop-blur-xl dark:border-white/10 dark:bg-[#0d1c19]/85"
        >
          <div className="mb-6 grid grid-cols-2 rounded-2xl bg-black/5 p-1 dark:bg-white/5">
            {(['login', 'register'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                className={`rounded-xl px-3 py-2 text-sm font-semibold capitalize transition ${
                  mode === value
                    ? 'bg-white text-ink shadow-sm dark:bg-teal-400 dark:text-teal-950'
                    : 'text-black/55 dark:text-white/55'
                }`}
              >
                {value}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' ? (
              <>
                <div className="space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-black/50 dark:text-white/50">
                    Account type
                  </span>
                  <div className="grid grid-cols-2 rounded-2xl bg-black/5 p-1 dark:bg-white/5">
                    {(
                      [
                        ['user', 'User'],
                        ['agent', 'Agent'],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRole(value)}
                        className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                          role === value
                            ? 'bg-white text-ink shadow-sm dark:bg-teal-400 dark:text-teal-950'
                            : 'text-black/55 dark:text-white/55'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs leading-5 text-black/50 dark:text-white/50">
                    {role === 'agent'
                      ? 'Agents can view every ticket, assign work, and update status.'
                      : 'Users can open tickets and follow their own requests.'}
                  </p>
                </div>
                <label className="block space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-black/50 dark:text-white/50">
                    Full name
                  </span>
                  <input
                    className={fieldClass}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    maxLength={100}
                  />
                </label>
              </>
            ) : null}
            <label className="block space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-black/50 dark:text-white/50">
                Username
              </span>
              <input
                className={fieldClass}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
                minLength={3}
                maxLength={50}
              />
            </label>
            <label className="block space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-black/50 dark:text-white/50">
                Password
              </span>
              <input
                className={fieldClass}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={mode === 'register' ? 8 : 1}
                maxLength={128}
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center rounded-2xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-600 disabled:opacity-60 dark:bg-teal-400 dark:text-teal-950"
            >
              {submitting
                ? 'Please wait…'
                : mode === 'login'
                  ? 'Enter the desk'
                  : role === 'agent'
                    ? 'Create agent account'
                    : 'Create account'}
            </button>
          </form>
        </motion.section>
      </div>
    </div>
  )
}
