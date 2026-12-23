import { Moon, Sun } from 'lucide-react'
import { motion } from 'motion/react'
import { useTheme } from '../lib/theme'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileTap={{ scale: 0.94 }}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/8 bg-white/70 text-ink shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-teal-100"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </motion.button>
  )
}
