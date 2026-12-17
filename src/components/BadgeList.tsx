import { useQuery } from '@tanstack/react-query'
import { Award, Gift, Handshake, Leaf, type LucideIcon } from 'lucide-react'
import { usersApi } from '../api/endpoints'
import { cn } from '../lib/cn'

const STYLES: Record<string, { icon: LucideIcon; tone: string }> = {
  FIRST_DEAL: { icon: Handshake, tone: 'bg-sky-600' },
  GENEROUS_GIVER: { icon: Gift, tone: 'bg-rose-600' },
  TRUSTED_TRADER: { icon: Award, tone: 'bg-amber-500' },
  ECO_HERO: { icon: Leaf, tone: 'bg-deal-700' },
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
    <div className="profile-badges flex flex-wrap gap-2">
      {shown.map((badge) => {
        const style = STYLES[badge.code] ?? { icon: Award, tone: 'bg-slate-500' }
        const Icon = style.icon
        return (
          <div
            key={badge.code}
            title={badge.description}
            className={cn(
              'flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm',
              badge.earned ? 'border-slate-200 bg-surface shadow-sm' : 'border-dashed border-slate-300 bg-slate-50 text-slate-400',
            )}
          >
            <span
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-full text-white',
                badge.earned ? style.tone : 'bg-slate-300',
              )}
            >
              <Icon size={15} />
            </span>
            <span className={cn('font-medium', badge.earned ? 'text-slate-800' : 'text-slate-500')}>{badge.name}</span>
            {!badge.earned && (
              <span className="text-xs tabular-nums">
                {badge.progress === badge.target ? 'Còn điều kiện' : badge.progress + '/' + badge.target}
              </span>
            )}
          </div>
        )
      })}
      {isMe && shown.some((badge) => !badge.earned) && (
        <details className="basis-full text-sm text-slate-600">
          <summary className="w-fit cursor-pointer py-2 text-brand-700">Điều kiện nhận huy hiệu</summary>
          <p>Chỉ tính giao dịch đã xác nhận bằng mã bàn giao hoặc QR.</p>
          <ul className="mt-2 space-y-1">
            {shown.filter((badge) => !badge.earned).map((badge) => (
              <li key={badge.code}><strong>{badge.name}</strong> · {badge.description}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
