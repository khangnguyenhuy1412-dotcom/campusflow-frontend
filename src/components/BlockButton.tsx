import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Ban, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { blocksApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { useBlockedUsers } from '../hooks/useBlockedUsers'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { isAdmin } from '../lib/moderation'

/**
 * Block / unblock another user. Blocking stops chats and exchange requests in both directions;
 * the other person is not told.
 */
export function BlockButton({ userId, userName, variant = 'text', className }: { userId: number; userName: string; variant?: 'icon' | 'text'; className?: string }) {
  const { status, user } = useAuth()
  const queryClient = useQueryClient()
  const blocks = useBlockedUsers()
  const blocked = blocks.data?.content.some((entry) => entry.id === userId) ?? false

  const toggle = useMutation({
    mutationFn: () => (blocked ? blocksApi.unblock(userId) : blocksApi.block(userId)),
    onSuccess: () => {
      toast.success(blocked ? `Đã bỏ chặn ${userName}` : `Đã chặn ${userName}. Hai bạn sẽ không nhắn tin hay giao dịch với nhau được nữa.`)
      void queryClient.invalidateQueries({ queryKey: ['blocks'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  if (status !== 'authenticated' || user?.id === userId || isAdmin(user?.roles)) return null

  function click() {
    if (blocked || window.confirm(`Chặn ${userName}? Bạn và người này sẽ không thể nhắn tin hay gửi yêu cầu giao dịch cho nhau. Họ sẽ không nhận được thông báo.`)) {
      toggle.mutate()
    }
  }

  const Icon = blocked ? ShieldCheck : Ban
  return (
    <button
      type="button"
      onClick={click}
      disabled={toggle.isPending || blocks.isPending}
      title={blocked ? 'Bỏ chặn người dùng' : 'Chặn người dùng'}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-50',
        variant === 'text'
          ? 'h-10 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600'
          : 'rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600',
        blocked && variant === 'text' && 'border-rose-200 bg-rose-50 text-rose-600',
        className,
      )}
    >
      <Icon size={16} />
      {variant === 'text' && (blocked ? 'Bỏ chặn' : 'Chặn')}
    </button>
  )
}
