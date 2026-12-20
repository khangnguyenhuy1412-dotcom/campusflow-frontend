import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, BadgeCheck, ShieldAlert, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { TrustSummary } from '../api/types'
import { cn } from '../lib/cn'
import { formatDateTime } from '../lib/format'

/** One line verdict from a user's deal record, so the other side can judge before committing. */
function trustVerdict(trust: TrustSummary, now: number): { label: string; tone: 'good' | 'new' | 'warn' | 'bad' } {
  if (trust.tradingBlockedUntil && new Date(trust.tradingBlockedUntil).getTime() > now) {
    return { label: 'Đang bị tạm khóa giao dịch', tone: 'bad' }
  }
  if (trust.recentStrikes > 0) return { label: `${trust.recentStrikes} lần bùng hàng trong 30 ngày`, tone: 'warn' }
  if (trust.recentReturns >= 3) return { label: `${trust.recentReturns} lần trả hàng trong 30 ngày`, tone: 'warn' }
  if (trust.newAccount) return { label: 'Tài khoản mới', tone: 'new' }
  return { label: 'Giao dịch đáng tin cậy', tone: 'good' }
}

const TONES = {
  good: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  new: 'border-sky-200 bg-sky-50 text-sky-800',
  warn: 'border-amber-200 bg-amber-50 text-amber-800',
  bad: 'border-rose-200 bg-rose-50 text-rose-800',
}

const ICONS = { good: BadgeCheck, new: Sparkles, warn: AlertTriangle, bad: ShieldAlert }

export function TrustFacts({ trust, className }: { trust: TrustSummary; className?: string }) {
  const [now] = useState(() => Date.now())
  const blocked = !!trust.tradingBlockedUntil && new Date(trust.tradingBlockedUntil).getTime() > now
  const verdict = trustVerdict(trust, now)
  const Icon = ICONS[verdict.tone]
  return (
    <div className={cn('space-y-1 rounded-xl border p-3 text-sm', TONES[verdict.tone], className)}>
      <p className="flex items-center gap-2 font-semibold">
        <Icon size={16} /> {verdict.label}
      </p>
      <p className="text-xs opacity-90">
        {trust.completedDeals} giao dịch hoàn tất · {trust.cancelledAfterAccept} lần hủy sau khi chốt · {trust.returns} lần trả hàng
        {trust.recentReturns > 0 && <> ({trust.recentReturns} trong 30 ngày)</>}
        {trust.warnings > 0 && <> · {trust.warnings} cảnh cáo</>} · tham gia {new Date(trust.memberSince).toLocaleDateString('vi-VN')}
      </p>
      {blocked && trust.tradingBlockedUntil && (
        <p className="text-xs">Khóa giao dịch đến {formatDateTime(trust.tradingBlockedUntil)}</p>
      )}
    </div>
  )
}

/** The other side's record, shown in the deal page (the seller sees the buyer's before accepting). */
export function CounterpartTrust({ exchangeId, name, load }: { exchangeId: number; name: string; load: () => Promise<TrustSummary> }) {
  const trust = useQuery({ queryKey: ['counterpart-trust', exchangeId], queryFn: load, staleTime: 60_000 })
  if (!trust.data) return null
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Độ tin cậy của {name}</p>
      <TrustFacts trust={trust.data} />
    </div>
  )
}

/** Shown on every page while a moderator has blocked the user's trading. */
export function TradingBlockedBanner({ load }: { load: () => Promise<TrustSummary> }) {
  const trust = useQuery({ queryKey: ['my-trust'], queryFn: load, staleTime: 5 * 60_000 })
  const [now] = useState(() => Date.now())
  const until = trust.data?.tradingBlockedUntil
  if (!until || new Date(until).getTime() <= now) return null
  return (
    <div className="border-t border-rose-100 bg-rose-50/90 px-4 py-2 text-center text-sm text-rose-800">
      Ban quản trị tạm khóa giao dịch của bạn đến {formatDateTime(until)}. Bạn vẫn xem tin và nhắn tin được; nếu có nhầm lẫn, hãy
      liên hệ Hỗ trợ.
    </div>
  )
}
