import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Pagination as PaginationState } from '../lib/types'

export function Pagination({
  pagination,
  onPageChange,
}: {
  pagination: PaginationState
  onPageChange: (page: number) => void
}) {
  if (pagination.total === 0) return null

  const start = (pagination.page - 1) * pagination.limit + 1
  const end = Math.min(pagination.page * pagination.limit, pagination.total)

  return (
    <div className="flex flex-col gap-3 rounded-[1.4rem] border border-black/8 bg-white/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-white/5">
      <p className="text-sm text-black/55 dark:text-white/55">
        Showing {start}-{end} of {pagination.total}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="inline-flex items-center gap-1 rounded-full border border-black/8 px-3 py-2 text-sm font-semibold disabled:opacity-40 dark:border-white/10"
        >
          <ChevronLeft size={16} />
          Prev
        </button>
        <span className="min-w-16 text-center text-sm font-semibold">
          {pagination.page} / {Math.max(pagination.totalPages, 1)}
        </span>
        <button
          type="button"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
          className="inline-flex items-center gap-1 rounded-full border border-black/8 px-3 py-2 text-sm font-semibold disabled:opacity-40 dark:border-white/10"
        >
          Next
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
