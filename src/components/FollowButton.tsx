import { BellPlus, BellRing } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { useFollowing } from '../hooks/useFollowing'
import { cn } from '../lib/cn'
import { isAdmin } from '../lib/moderation'

/** Follow a seller to be notified of their new listings. Guests go to login; hidden on your own profile. */
export function FollowButton({ userId, className }: { userId: number; className?: string }) {
  const { status, user } = useAuth()
  const following = useFollowing()
  const navigate = useNavigate()
  const location = useLocation()
  if (user?.id === userId || isAdmin(user?.roles)) return null
  const active = following.isFollowing(userId)

  function click() {
    if (status !== 'authenticated') {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    following.toggle(userId)
  }

  return (
    <button
      type="button"
      onClick={click}
      disabled={following.pending}
      aria-pressed={active}
      className={cn(
        'inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-sm font-semibold transition disabled:opacity-60',
        active ? 'border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100' : 'bg-brand-gradient text-white shadow-md shadow-brand-500/25 hover:brightness-110',
        className,
      )}
    >
      {active ? <BellRing size={16} /> : <BellPlus size={16} />}
      {active ? 'Đang theo dõi' : 'Theo dõi'}
    </button>
  )
}
