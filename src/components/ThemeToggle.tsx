import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'

type Theme = 'dark' | 'light'
const STORAGE_KEY = 'campusflow.theme'

/** Switches between the light (default) and dark theme; the choice is remembered on this device. */
export function ThemeToggle({ className = '', withLabel = false }: { className?: string; withLabel?: boolean }) {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'))
  const next: Theme = theme === 'dark' ? 'light' : 'dark'

  function toggle() {
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // private mode: the choice simply lasts until the page is closed
    }
    setTheme(next)
  }

  const label = next === 'light' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={
        withLabel
          ? `flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-mist ${className}`
          : `h-11 w-11 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-brand-50 hover:text-brand-700 ${className || 'flex'}`
      }
    >
      {theme === 'dark' ? <Sun size={withLabel ? 17 : 20} aria-hidden /> : <Moon size={withLabel ? 17 : 20} aria-hidden />}
      {withLabel && (theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối')}
    </button>
  )
}
