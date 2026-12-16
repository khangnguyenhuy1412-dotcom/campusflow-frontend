import { ChevronDown, Menu } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useOutletContext } from 'react-router'
import { useClickOutside } from '../hooks/useClickOutside'

/** Render HomePage's existing filter buttons in the header, without a second query. */
export function CategoryMenu({ children }: { children: ReactNode }) {
  const slot = useOutletContext<HTMLElement | null>()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  useClickOutside(root, open, () => setOpen(false))

  if (!slot) return null
  return createPortal(
    <div
      ref={root}
      className="departments"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) trigger.current?.focus()
      }}
    >
      <button ref={trigger} type="button" aria-expanded={open} aria-controls="category-options" onClick={() => setOpen(!open)}>
        <Menu size={18} aria-hidden />
        <span>Danh mục</span>
        <ChevronDown size={15} aria-hidden />
      </button>
      <section
        id="category-options"
        aria-label="Danh mục"
        hidden={!open}
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('button')) {
            setOpen(false)
            trigger.current?.focus()
          }
        }}
      >
        {children}
      </section>
    </div>,
    slot,
  )
}
