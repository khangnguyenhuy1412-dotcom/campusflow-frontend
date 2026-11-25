import { useQuery } from '@tanstack/react-query'
import { Award, Gift, Handshake, Leaf, type LucideIcon } from 'lucide-react'
import { usersApi } from '../api/endpoints'
import { cn } from '../lib/cn'

const STYLES: Record<string, { icon: LucideIcon; tone: string }> = {
  FIRST_DEAL: { icon: Handshake, tone: 'from-sky-400 to-sky-600' },
  GENEROUS_GIVER: { icon: Gift, tone: 'from-rose-400 to-pink-600' },
  TRUSTED_TRADER: { icon: Award, tone: 'from-amber-400 to-orange-500' },
  ECO_HERO: { icon: Leaf, tone: 'from-emerald-400 to-green-600' },
}

/**
 * Reputation badges on a profile. Everyone sees the earned ones; on your own profile the others
 * are shown greyed out with your progress, so you know what to aim for.
 */
export function BadgeList({ userId, isMe }: { userId: number; isMe: boolean }) {
  const badges = useQuery({ queryKey: ['badges', userId], queryFn: () => usersApi.badges(userId) })
  const shown = (badges.data ?? []).filter((badge) => badge.earned || isMe)
  if (shown.length === 0) return null

  return (
    <div className="flex flex-wrap gap-2">
      {shown.map((badge) => {
        const style = STYLES[badge.code] ?? { icon: Award, tone: 'from-slate-400 to-slate-600' }
        const Icon = style.icon
        return (
          <div
            key={badge.code}
            title={badge.description}
            className={cn(
              'flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm',
              badge.earned ? 'border-slate-200 bg-white shadow-sm' : 'border-dashed border-slate-300 bg-slate-50 text-slate-400',
            )}
          >
            <span
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-full text-white',
                badge.earned ? `bg-gradient-to-br ${style.tone}` : 'bg-slate-300',
              )}
            >
              <Icon size={15} />
            </span>
            <span className={cn('font-medium', badge.earned ? 'text-slate-800' : 'text-slate-500')}>{badge.name}</span>
            {!badge.earned && (
              <span className="text-xs tabular-nums">
                {badge.progress}/{badge.target}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
