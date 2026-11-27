import { Heart } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { useFavorites } from '../hooks/useFavorites'
import { cn } from '../lib/cn'
import { isAdmin } from '../lib/moderation'

/**
 * Heart that saves a listing. "overlay" sits on a card photo, "button" is a full-size button on
 * the detail page. Guests are sent to the login page; owners never see it.
 */
export function FavoriteButton({ itemId, ownerId, variant = 'overlay', className }: { itemId: number; ownerId: number; variant?: 'overlay' | 'button'; className?: string }) {
  const { status, user } = useAuth()
  const favorites = useFavorites()
  const navigate = useNavigate()
  const location = useLocation()
  if (user?.id === ownerId || isAdmin(user?.roles)) return null
  const saved = favorites.isSaved(itemId)

  function click(event: MouseEvent) {
    // The overlay sits inside the card's link
    event.preventDefault()
    event.stopPropagation()
    if (status !== 'authenticated') {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    favorites.toggle(itemId)
  }

  const label = saved ? 'Bỏ lưu tin' : 'Lưu tin'
  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={click}
        aria-pressed={saved}
        className={cn(
          'inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition',
          saved ? 'border-rose-200 bg-rose-50 text-rose-600' : 'border-slate-200 bg-white text-slate-700 hover:border-rose-200 hover:text-rose-600',
          className,
        )}
      >
        <Heart size={18} className={cn(saved && 'fill-rose-500 text-rose-500')} />
        {saved ? 'Đã lưu' : 'Lưu tin'}
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={click}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-110',
        saved ? 'text-rose-500' : 'text-slate-500 hover:text-rose-500',
        className,
      )}
    >
      <Heart size={18} className={cn(saved && 'fill-rose-500')} />
    </button>
  )
}
