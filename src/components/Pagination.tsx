import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../lib/cn'

interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

/** Page numbers to show around the current one, with gaps as null: 1 … 4 5 6 … 12 */
function pageList(page: number, total: number): (number | null)[] {
  const pages = new Set([0, total - 1, page - 1, page, page + 1].filter((value) => value >= 0 && value < total))
  const sorted = [...pages].sort((a, b) => a - b)
  return sorted.flatMap((value, index) => (index > 0 && value - sorted[index - 1] > 1 ? [null, value] : [value]))
}

/** Zero-based page navigation, as used by the backend. */
export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null
  const button = 'flex h-10 min-w-10 items-center justify-center rounded-xl px-3 text-sm font-medium transition disabled:opacity-40'
  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Phân trang">
      <button disabled={page === 0} onClick={() => onChange(page - 1)} className={cn(button, 'bg-white ring-1 ring-slate-200 hover:bg-slate-50')} aria-label="Trang trước">
        <ChevronLeft size={18} />
      </button>
      {pageList(page, totalPages).map((value, index) =>
        value === null ? (
          <span key={`gap-${index}`} className="px-1 text-slate-400">
            …
          </span>
        ) : (
          <button
            key={value}
            onClick={() => onChange(value)}
            aria-current={value === page ? 'page' : undefined}
            className={cn(button, value === page ? 'bg-brand-gradient text-white shadow-md shadow-brand-500/25' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50')}
          >
            {value + 1}
          </button>
        ),
      )}
      <button disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)} className={cn(button, 'bg-white ring-1 ring-slate-200 hover:bg-slate-50')} aria-label="Trang sau">
        <ChevronRight size={18} />
      </button>
    </nav>
  )
}
