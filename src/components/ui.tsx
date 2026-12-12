import { Star, X } from 'lucide-react'
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { forwardRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { assetUrl } from '../api/client'
import { cn } from '../lib/cn'

/** Shared UI building blocks, styled once so every page looks the same. */

export function Spinner({ label = 'Đang tải...', className = '' }: { label?: string; className?: string }) {
  return (
    <div className={cn('flex items-center justify-center gap-2 py-10 text-sm text-slate-500', className)} role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-100 border-t-brand-600" />
      {label}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-brand-100/70', className)} />
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
      {message}
    </div>
  )
}

export function SuccessBox({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{children}</div>
}

type ButtonVariant = 'primary' | 'deal' | 'secondary' | 'ghost' | 'danger' | 'soft'
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

// Block style: solid colours; the main actions sit on a darker "ledge" and press down when clicked
const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-600 text-white shadow-block-sm hover:bg-brand-700 active:translate-y-[3px] active:shadow-none disabled:opacity-60 disabled:active:translate-y-0',
  deal: 'bg-deal-700 text-white shadow-[0_3px_0_0_var(--color-deal-800)] hover:bg-deal-800 active:translate-y-[3px] active:shadow-none disabled:opacity-60 disabled:active:translate-y-0',
  secondary: 'border-2 border-slate-200 bg-white text-slate-800 hover:border-brand-300 hover:bg-brand-50 disabled:opacity-60',
  soft: 'bg-brand-100 text-brand-800 hover:bg-brand-200 disabled:opacity-60',
  ghost: 'text-slate-600 hover:bg-brand-50 hover:text-brand-800 disabled:opacity-50',
  danger: 'bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-100 disabled:opacity-60',
}

// md and lg meet the 44 px touch target; sm is for dense admin tables
const BUTTON_SIZES = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, className = '', children, disabled, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,border-color,color,transform,box-shadow] duration-150 disabled:cursor-not-allowed',
        BUTTON_STYLES[variant],
        BUTTON_SIZES[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />}
      {children}
    </button>
  )
})

const CONTROL =
  'w-full min-h-11 rounded-xl border-2 bg-white px-3.5 py-2.5 text-[15px] text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15'

function FieldShell({ label, error, hint, htmlFor, children }: { label?: string; error?: string; hint?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="block">
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-slate-800">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-medium text-red-700" role="alert">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>
      )}
    </div>
  )
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; hint?: string }

/** Labelled input with its validation error, usable with react-hook-form's register(). */
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ label, error, hint, id, className = '', ...props }, ref) {
  const inputId = id ?? props.name
  return (
    <FieldShell label={label} error={error} hint={hint} htmlFor={inputId}>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        className={cn(CONTROL, error ? 'border-red-400' : 'border-slate-200', className)}
        {...props}
      />
    </FieldShell>
  )
})

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string; hint?: string }

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { label, error, hint, id, className = '', ...props },
  ref,
) {
  const inputId = id ?? props.name
  return (
    <FieldShell label={label} error={error} hint={hint} htmlFor={inputId}>
      <textarea
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        className={cn(CONTROL, 'resize-y', error ? 'border-red-400' : 'border-slate-200', className)}
        {...props}
      />
    </FieldShell>
  )
})

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ label, error, id, className = '', children, ...props }, ref) {
  const inputId = id ?? props.name
  return (
    <FieldShell label={label} error={error} htmlFor={inputId}>
      <select
        ref={ref}
        id={inputId}
        className={cn(CONTROL, 'cursor-pointer pr-8', error ? 'border-red-400' : 'border-slate-200', className)}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  )
})

export function Avatar({ name, url, size = 40, className = '' }: { name: string; url: string | null; size?: number; className?: string }) {
  const src = assetUrl(url)
  const initials = name.split(' ').filter(Boolean).slice(-2).map((word) => word[0]).join('').toUpperCase()
  return src ? (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      className={cn('shrink-0 rounded-full object-cover ring-2 ring-white', className)}
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-brand-600 font-bold text-white ring-2 ring-white', className)}
      style={{ width: size, height: size, fontSize: size / 2.6 }}
      aria-hidden
    >
      {initials}
    </span>
  )
}

type BadgeTone = 'slate' | 'brand' | 'amber' | 'sky' | 'emerald' | 'rose' | 'violet'

const BADGE_TONES: Record<BadgeTone, string> = {
  slate: 'bg-slate-100 text-slate-700',
  brand: 'bg-brand-100 text-brand-800',
  amber: 'bg-amber-100 text-amber-900',
  sky: 'bg-sky-100 text-sky-800',
  emerald: 'bg-deal-100 text-deal-800',
  rose: 'bg-rose-100 text-rose-800',
  violet: 'bg-violet-100 text-violet-800',
}

export function Badge({ children, tone = 'slate', className = '' }: { children: ReactNode; tone?: BadgeTone; className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', BADGE_TONES[tone], className)}>
      {children}
    </span>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-2xl border-2 border-brand-100 bg-white p-5', className)}>{children}</div>
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-brand-200 bg-white px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-block-sm">{icon}</div>
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (value: T) => void; tabs: { value: T; label: ReactNode }[] }) {
  return (
    <div className="scrollbar-none inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border-2 border-brand-100 bg-white p-1" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          role="tab"
          aria-selected={tab.value === value}
          onClick={() => onChange(tab.value)}
          className={cn(
            'min-h-9 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors',
            tab.value === value ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800',
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

export function Stars({ value, size = 16, onChange }: { value: number; size?: number; onChange?: (value: number) => void }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const icon = <Star size={size} className={star <= value ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'} />
        return onChange ? (
          <button key={star} type="button" onClick={() => onChange(star)} aria-label={`${star} sao`} className="rounded p-1 transition-transform hover:scale-110">
            {icon}
          </button>
        ) : (
          <span key={star}>{icon}</span>
        )
      })}
    </span>
  )
}

/** Accessible modal dialog rendered in a portal; closes on Escape or a backdrop click. */
export function Modal({ open, onClose, title, children, size = 'md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; size?: 'md' | 'lg' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 animate-fade-in bg-ink/50" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'relative max-h-[90vh] w-full animate-pop-in overflow-y-auto rounded-t-3xl border-2 border-brand-100 bg-white p-6 shadow-2xl sm:rounded-3xl',
          size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md',
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Đóng" className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-brand-50 hover:text-brand-800">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
