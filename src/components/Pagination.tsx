interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

/** Zero-based page navigation, as used by the backend. */
export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null
  return (
    <nav className="mt-6 flex items-center justify-center gap-3 text-sm" aria-label="Phân trang">
      <button
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-40"
      >
        ← Trước
      </button>
      <span className="text-slate-600">
        Trang {page + 1} / {totalPages}
      </span>
      <button
        disabled={page + 1 >= totalPages}
        onClick={() => onChange(page + 1)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-40"
      >
        Sau →
      </button>
    </nav>
  )
}
