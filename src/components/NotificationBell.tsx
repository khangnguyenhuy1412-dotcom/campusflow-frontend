import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CheckCheck } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { rewardsApi } from '../api/rewards'
import { useAuth } from '../auth/useAuth'
import { notificationsApi } from '../api/endpoints'
import type { AppNotification } from '../api/types'
import { useClickOutside } from '../hooks/useClickOutside'
import { timeAgo } from '../lib/format'
import { Avatar, Spinner } from './ui'
import { cn } from '../lib/cn'

/** Where a notification leads when clicked. */
function targetOf(notification: AppNotification): string | null {
  if (notification.exchangeRequestId) return `/exchanges/${notification.exchangeRequestId}`
  if (notification.itemId) return `/items/${notification.itemId}`
  if (notification.type === 'GIFT_REDEMPTION_UPDATED') return '/me/rewards?tab=gifts'
  if (notification.type === 'WALLET_CREDITED' || notification.type === 'WITHDRAWAL_UPDATED') return '/me/wallet'
  if (notification.supportTicketId) return `/support/${notification.supportTicketId}`
  return null
}

/** The bell; `labelled` renders it as a nav pill with the word "Thông báo" next to it (desktop header). */
export function NotificationBell({ labelled = false }: { labelled?: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useClickOutside(ref, open, close)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // A slow poll is the fallback when the WebSocket is down; pushes refresh it immediately
  const { user } = useAuth()
  const wallet = useQuery({
    queryKey: ['rewards', 'wallet', user?.id], queryFn: rewardsApi.wallet,
    enabled: !!user && !user.roles.includes('ROLE_ADMIN'), retry: false, refetchInterval: 120_000,
  })
  const waiting = wallet.data?.grants.filter((g) => g.state === 'READY').length ?? 0
  const unread = useQuery({ queryKey: ['notifications-unread'], queryFn: notificationsApi.unreadCount, refetchInterval: 60_000 })
  const list = useQuery({ queryKey: ['notifications'], queryFn: () => notificationsApi.list(), enabled: open })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] })
    queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
  }
  const markAll = useMutation({ mutationFn: notificationsApi.markAllRead, onSuccess: refresh })

  async function openNotification(notification: AppNotification) {
    setOpen(false)
    if (!notification.read) {
      await notificationsApi.markRead(notification.id).catch(() => undefined)
      refresh()
    }
    const target = targetOf(notification)
    if (target) navigate(target)
  }

  const count = (unread.data?.unread ?? 0) + waiting

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'relative flex h-11 items-center gap-2 rounded-xl transition-colors',
          labelled ? 'px-3.5 text-[15px] font-medium' : 'w-11 justify-center',
          open ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-mist hover:text-ink',
        )}
        aria-label={`Thông báo${count ? ` (${count} chưa đọc)` : ''}`}
        aria-expanded={open}
      >
        <span className="relative">
          <Bell size={20} aria-hidden />
          {count > 0 && (
            <span className="absolute -right-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-surface">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </span>
        {labelled && <span className="hidden xl:inline">Thông báo</span>}
      </button>

      {open && (
        <div className="absolute -right-12 top-full z-30 mt-2 w-[22rem] sm:right-0 max-w-[calc(100vw-2rem)] animate-pop-in overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="font-semibold">Thông báo</p>
            {!!unread.data?.unread && (
              <button onClick={() => markAll.mutate()} className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-800">
                <CheckCheck size={14} /> Đánh dấu đã đọc
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {waiting > 0 && <button className="w-full bg-mist p-4 text-left text-sm text-brand-700" onClick={() => { close(); navigate('/me/rewards') }}>
              Bạn có {waiting} phần thưởng đang chờ nhận →
            </button>}
            {list.isPending ? (
              <Spinner />
            ) : !list.data?.content.length ? (
              waiting ? null : <p className="px-4 py-10 text-center text-sm text-slate-500">Bạn chưa có thông báo nào.</p>
            ) : (
              list.data.content.map((notification) => (
                <button
                  key={notification.id}
                  onClick={() => openNotification(notification)}
                  className={cn(
                    'flex w-full gap-3 border-b border-line/60 px-4 py-3 text-left transition hover:bg-mist',
                    !notification.read && 'bg-brand-50/50',
                  )}
                >
                  {notification.actor ? (
                    <Avatar name={notification.actor.fullName} url={notification.actor.avatarUrl} size={36} />
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-600">
                      <Bell size={16} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-slate-900">{notification.title}</span>
                    <span className="line-clamp-2 block text-xs text-slate-500">{notification.message}</span>
                    <span className="mt-1 block text-xs text-slate-400">{timeAgo(notification.createdAt)}</span>
                  </span>
                  {!notification.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
