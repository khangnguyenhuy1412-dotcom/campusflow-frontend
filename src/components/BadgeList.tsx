import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Award, BookOpen, Check, Gift, Handshake, Leaf, LockKeyhole, Pin, PinOff, ShieldCheck,
  Sprout, Star, Trees, Users, type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { usersApi } from '../api/endpoints'
import type { Badge } from '../api/types'
import { errorMessage } from '../lib/errors'
import { EmptyState } from './ui'

const icons: Record<string, LucideIcon> = {
  FIRST_DEAL: Handshake, GREEN_SEED: Sprout, GENEROUS_GIVER: Gift, STUDY_SUPPORTER: BookOpen,
  ECO_HERO: Leaf, GREEN_AMBASSADOR: Trees, COMMUNITY_CONNECTOR: Users,
  TRUSTED_TRADER: Award, TRUSTED_MEMBER: Star, SAFE_TRADE: ShieldCheck,
}

function pinnedBadges(badges: Badge[]) {
  return badges.filter((badge) => badge.earned && badge.pinOrder != null)
    .sort((a, b) => Number(a.pinOrder) - Number(b.pinOrder))
}

function Medal({ code }: { code: string }) {
  const Icon = icons[code] ?? Award
  return <span aria-hidden="true" className="badge-medal" data-code={code}><Icon strokeWidth={1.65} /></span>
}

export function PinnedBadges({ badges, open }: { badges: Badge[]; open: () => void }) {
  const pinned = pinnedBadges(badges)
  if (!pinned.length) return null
  return (
    <div className="profile-badges flex flex-wrap gap-2">
      {pinned.map(({ code, name, description }) => (
        <button key={code} onClick={open} title={description}>
          <Medal code={code} />{name}
        </button>
      ))}
    </div>
  )
}

// Avoid rounding a rating just below the threshold up to a passing score.
const score = (value: number) => (Math.floor(value * 100 + Number.EPSILON * value * 100) / 100).toLocaleString('vi-VN')

function Progress({ conditions }: Pick<Badge, 'conditions'>) {
  return (
    <ul className="badge-criteria">
      {conditions.map(({ label, value, target }) => (
        <li key={label}>
          <div>
            <span>{label}</span>
            <strong>
              {value >= target && <Check size={14} aria-label="Đã đủ" />}
              {score(value)} / {score(target)}
            </strong>
          </div>
          <progress aria-label={label} value={Math.min(value, target)} max={target} />
        </li>
      ))}
    </ul>
  )
}

export function BadgeList({ userId, badges, isMe }: { userId: number; badges: Badge[]; isMe: boolean }) {
  const client = useQueryClient()
  const earned = badges.filter((badge) => badge.earned)
  const pinned = pinnedBadges(earned)
  const full = pinned.length >= 3
  const save = useMutation({
    mutationFn: usersApi.saveBadgePins,
    onSuccess: async (updated) => {
      await client.cancelQueries({ queryKey: ['badges', userId] })
      client.setQueryData(['badges', userId, 'owner'], updated)
      void client.invalidateQueries({ queryKey: ['badges', userId, 'public'] })
    },
    onError: (error) => {
      toast.error(errorMessage(error))
      void client.invalidateQueries({ queryKey: ['badges', userId] })
    },
  })

  if (!isMe && !earned.length) return <EmptyState icon={<Award size={28} />} title="Chưa có huy hiệu nào" />

  const visible = isMe ? [...earned, ...badges.filter((badge) => !badge.earned)] : earned
  return (
    <section className="badge-collection" aria-label="Thành tích">
      <div className="badge-heading">
        <div>
          <h2>Bộ sưu tập huy hiệu</h2>
          {isMe && <p>Chỉ tính giao dịch đã xác nhận bằng mã bàn giao hoặc QR, cùng các đánh giá công khai từ giao dịch đó.</p>}
        </div>
        <span aria-live="polite">
          {isMe ? <>Đã đạt <b>{earned.length}/{badges.length}</b> · Đã ghim <b>{pinned.length}/3</b></> : <>{earned.length} huy hiệu</>}
        </span>
      </div>
      {isMe && (
        <p className="badge-hint">
          <Pin size={16} aria-hidden="true" />
          {full ? 'Bỏ ghim một huy hiệu để chọn huy hiệu khác.' : 'Ghim tối đa 3 huy hiệu đã đạt để hiển thị trên hồ sơ theo thứ tự bạn chọn.'}
        </p>
      )}
      <div className="badge-grid">
        {visible.map((badge) => {
          const { code, name, description, pinOrder } = badge
          const selected = pinOrder != null && badge.earned
          const PinIcon = selected ? PinOff : Pin
          return (
            <article className="badge-entry" key={code} data-earned={badge.earned}>
              <div className="badge-title">
                <Medal code={code} />
                <div>
                  <h3>{name}</h3>
                  <span>
                    {!badge.earned ? <><LockKeyhole size={13} /> Chưa đạt</> :
                      selected ? <><Pin size={13} /> Đã ghim · {pinOrder}</> : <><Check size={14} /> Đã đạt</>}
                  </span>
                </div>
              </div>
              {isMe && !badge.earned ? (
                <>
                  {(code === 'STUDY_SUPPORTER' || code === 'SAFE_TRADE') && <p>{description}</p>}
                  <Progress conditions={badge.conditions} />
                </>
              ) : <p>{description}</p>}
              {isMe && badge.earned && (
                <button
                  aria-label={(selected ? 'Bỏ ghim ' : 'Ghim ') + name}
                  disabled={save.isPending || (!selected && full)}
                  onClick={() => {
                    const codes = pinned.map((item) => item.code)
                    save.mutate(selected ? codes.filter((item) => item !== code) : [...codes, code])
                  }}
                >
                  <PinIcon size={15} />{selected ? 'Bỏ ghim' : 'Ghim lên hồ sơ'}
                </button>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
