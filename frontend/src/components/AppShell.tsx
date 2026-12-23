import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, LogOut, Plus, Ticket } from 'lucide-react'
import { motion } from 'motion/react'
import { ThemeToggle } from './ThemeToggle'
import { useAuth } from '../lib/auth'

const links = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/tickets', label: 'Tickets', icon: Ticket },
  { to: '/tickets/new', label: 'New ticket', icon: Plus },
]

export function AppShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  function linkIsActive(to: string) {
    if (to === '/') return location.pathname === '/'
    if (to === '/tickets') {
      return (
        location.pathname === '/tickets' ||
        /^\/tickets\/(?!new$)[^/]+(?:\/edit)?$/.test(location.pathname)
      )
    }
    return location.pathname === to
  }

  return (
    <div className="min-h-svh bg-[#f4f1ea] text-ink dark:bg-[#071311] dark:text-teal-50">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-16 top-0 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl" />
        <div className="absolute right-0 top-24 h-80 w-80 rounded-full bg-amber-300/10 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-svh max-w-7xl gap-6 px-4 py-4 lg:px-6">
        <aside className="max-h-screen hidden w-64 shrink-0 flex-col rounded-[2rem] border border-black/8 bg-white/70 p-5 shadow-xl shadow-teal-950/5 backdrop-blur-xl dark:border-white/10 dark:bg-white/5 lg:flex">
          <div>
            <p className="font-display text-3xl">Lumen</p>
            <p className="mt-1 text-sm text-black/50 dark:text-white/50">Ticket desk</p>
          </div>
          <nav className="mt-8 space-y-2">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={() =>
                  `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
                    linkIsActive(link.to)
                      ? 'bg-teal-700 text-white dark:bg-teal-400 dark:text-teal-950'
                      : 'text-black/65 hover:bg-black/5 dark:text-white/70 dark:hover:bg-white/5'
                  }`
                }
              >
                <link.icon size={18} />
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto rounded-3xl bg-black/4 p-4 dark:bg-white/5">
            <p className="text-sm font-semibold">{user?.name}</p>
            <p className="text-xs uppercase tracking-[0.16em] text-black/45 dark:text-white/45">
              {user?.role} · @{user?.username}
            </p>
            <button
              type="button"
              onClick={() => {
                logout()
                navigate('/login')
              }}
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-teal-800 dark:text-teal-300"
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="mb-4 flex items-center justify-between rounded-[1.6rem] border border-black/8 bg-white/70 px-4 py-3 backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
            <div>
              <p className="font-display text-2xl lg:hidden">Lumen</p>
              <p className="hidden text-sm text-black/55 dark:text-white/55 lg:block">
                {user?.role === 'agent' ? 'Agent workspace' : 'Your support workspace'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                type="button"
                onClick={() => {
                  logout()
                  navigate('/login')
                }}
                className="inline-flex h-10 items-center rounded-full border border-black/8 px-3 text-sm font-semibold lg:hidden dark:border-white/10"
              >
                Sign out
              </button>
              <button
                type="button"
                onClick={() => navigate('/tickets/new')}
                className="inline-flex items-center gap-2 rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white dark:bg-teal-400 dark:text-teal-950"
              >
                <Plus size={16} />
                New
              </button>
            </div>
          </header>

          <nav className="mb-4 flex gap-2 overflow-x-auto lg:hidden">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={() =>
                  `rounded-full px-4 py-2 text-sm font-semibold ${
                    linkIsActive(link.to)
                      ? 'bg-teal-700 text-white dark:bg-teal-400 dark:text-teal-950'
                      : 'bg-white/70 dark:bg-white/5'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <motion.main
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex-1 pb-8"
          >
            <Outlet />
          </motion.main>
        </div>
      </div>
    </div>
  )
}
