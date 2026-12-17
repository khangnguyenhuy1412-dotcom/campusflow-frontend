import { X } from 'lucide-react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

/** One set of controls. Only its presentation changes at the mobile breakpoint. */
export function FilterPanel({ children, onDismiss }: { children: ReactNode; onDismiss: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current!
    const narrow = window.matchMedia('(max-width: 39.999rem)')
    const show = () => {
      dialog.close()
      if (narrow.matches) dialog.showModal()
      else dialog.show()
    }
    show()
    narrow.addEventListener('change', show)
    return () => {
      narrow.removeEventListener('change', show)
      dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className="filter-panel"
      aria-label="Bộ lọc tin đăng"
      onCancel={onDismiss}
      onClick={(event) => { if (event.target === event.currentTarget) onDismiss() }}
    >
      <div className="filter-content">
        <div className="mb-4 flex items-center justify-between sm:hidden">
          <h2 className="display-title text-3xl">Bộ lọc</h2>
          <button type="button" aria-label="Đóng bộ lọc" className="grid size-11 place-items-center" onClick={onDismiss}>
            <X size={20} />
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
        <button type="button" onClick={onDismiss} className="mt-5 min-h-11 w-full rounded-md bg-ink text-sm font-medium text-canvas sm:hidden">
          Xem kết quả
        </button>
      </div>
    </dialog>
  )
}
