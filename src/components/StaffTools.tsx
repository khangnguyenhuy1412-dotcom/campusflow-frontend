import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Ban, EyeOff, RotateCcw, ShieldCheck, Trash2, UserCheck } from 'lucide-react'
import { toast } from 'sonner'
import { adminApi, aiApi, moderationApi } from '../api/endpoints'
import type { ItemDetail } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { useAiEnabled } from '../lib/aiStatus'
import { errorMessage } from '../lib/errors'
import { isAdmin, isStaff } from '../lib/moderation'
import { AiInsightCard } from './AiInsightCard'
import { PartyRecord } from './CaseDecisionForm'
import { Button } from './ui'

/** Asks staff for the reason the user will be told; null when they cancel. */
function askReason(question: string): string | null {
  const answer = window.prompt(question)
  if (answer === null) return null
  return answer.trim()
}

/**
 * Moderation right on a listing page: take it down (its open deals are cancelled and the owner is
 * told why) or put a removed one back (as hidden, for the owner to show again).
 */
export function StaffItemTools({ item }: { item: ItemDetail }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['item', item.id] })
    void queryClient.invalidateQueries({ queryKey: ['items'] })
  }
  const remove = useMutation({
    mutationFn: (note: string) => moderationApi.removeItem(item.id, note),
    onSuccess: () => {
      toast.success('Đã gỡ tin; người đăng đã được thông báo')
      refresh()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const restore = useMutation({
    mutationFn: () => moderationApi.restoreItem(item.id),
    onSuccess: () => {
      toast.success('Đã khôi phục tin (ở trạng thái ẩn)')
      refresh()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  if (!isStaff(user?.roles) || user?.id === item.owner.id) return null

  return (
    <div className="space-y-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-100">
      <p className="flex items-center gap-2 font-semibold">
        <ShieldCheck size={16} /> Kiểm duyệt
      </p>
      {item.status === 'REMOVED' ? (
        <Button size="sm" variant="secondary" loading={restore.isPending} onClick={() => restore.mutate()}>
          <RotateCcw size={14} /> Khôi phục tin
        </Button>
      ) : item.status !== 'DELETED' ? (
        <Button
          size="sm"
          variant="danger"
          loading={remove.isPending}
          onClick={() => {
            const note = askReason('Lý do gỡ tin (người đăng sẽ thấy):')
            if (note) remove.mutate(note)
          }}
        >
          <Trash2 size={14} /> Gỡ tin
        </Button>
      ) : null}
      <PartyRecord userId={item.owner.id} role="Người đăng" name={item.owner.fullName} />
    </div>
  )
}

/** Hide (or show again) a comment under a listing. */
export function StaffCommentTool({ commentId, itemId, hidden }: { commentId: number; itemId: number; hidden: boolean }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const toggle = useMutation({
    mutationFn: (note: string | null) => (hidden ? moderationApi.restoreComment(commentId) : moderationApi.hideComment(commentId, note)),
    onSuccess: () => {
      toast.success(hidden ? 'Đã hiện lại bình luận' : 'Đã ẩn bình luận')
      void queryClient.invalidateQueries({ queryKey: ['comments', itemId] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  if (!isStaff(user?.roles)) return null
  return (
    <button
      type="button"
      disabled={toggle.isPending}
      className="flex items-center gap-1 text-amber-700 hover:underline"
      onClick={() => {
        if (hidden) return toggle.mutate(null)
        const note = askReason('Lý do ẩn bình luận:')
        if (note !== null) toggle.mutate(note || null)
      }}
    >
      {hidden ? <RotateCcw size={12} /> : <EyeOff size={12} />} {hidden ? 'Hiện lại' : 'Ẩn'}
    </button>
  )
}

/** Hide a false or abusive review; the reputation score is recalculated without it. */
export function StaffReviewTool({ reviewId, userId }: { reviewId: number; userId: number }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const hide = useMutation({
    mutationFn: (note: string | null) => moderationApi.hideReview(reviewId, note),
    onSuccess: () => {
      toast.success('Đã ẩn đánh giá; điểm uy tín được tính lại')
      void queryClient.invalidateQueries({ queryKey: ['user-reviews', userId] })
      void queryClient.invalidateQueries({ queryKey: ['profile', userId] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  if (!isStaff(user?.roles)) return null
  return (
    <button
      type="button"
      disabled={hide.isPending}
      className="flex items-center gap-1 text-xs text-amber-700 hover:underline"
      onClick={() => {
        const note = askReason('Lý do ẩn đánh giá:')
        if (note !== null) hide.mutate(note || null)
      }}
    >
      <EyeOff size={12} /> Ẩn đánh giá
    </button>
  )
}

/** On a profile: the user's deal record, ban, and (admins only) lifting a ban. */
export function StaffUserTools({ userId, name }: { userId: number; name: string }) {
  const { user } = useAuth()
  const aiOn = useAiEnabled()
  const ban = useMutation({
    mutationFn: (note: string) => moderationApi.ban(userId, note),
    onSuccess: () => toast.success(`Đã khóa tài khoản ${name}`),
    onError: (error) => toast.error(errorMessage(error)),
  })
  const unban = useMutation({
    mutationFn: () => adminApi.unban(userId),
    onSuccess: () => toast.success(`Đã mở khóa tài khoản ${name}`),
    onError: (error) => toast.error(errorMessage(error)),
  })
  if (!isStaff(user?.roles) || user?.id === userId) return null
  return (
    <div className="space-y-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-100">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto flex items-center gap-2 font-semibold">
          <ShieldCheck size={16} /> Kiểm duyệt người dùng
        </p>
        <Button
          size="sm"
          variant="danger"
          loading={ban.isPending}
          onClick={() => {
            const note = askReason(`Lý do khóa tài khoản ${name} (người dùng sẽ nhận email):`)
            if (note) ban.mutate(note)
          }}
        >
          <Ban size={14} /> Khóa tài khoản
        </Button>
        {isAdmin(user?.roles) && (
          <Button size="sm" variant="secondary" loading={unban.isPending} onClick={() => window.confirm(`Mở khóa tài khoản ${name}?`) && unban.mutate()}>
            <UserCheck size={14} /> Mở khóa
          </Button>
        )}
      </div>
      <PartyRecord userId={userId} role="Hồ sơ giao dịch" name={name} />
      {aiOn && (
        <AiInsightCard
          title="AI tóm tắt hồ sơ"
          description="AI đọc hồ sơ giao dịch, vi phạm và báo cáo để gợi ý mức tin cậy. Bạn vẫn là người quyết định."
          load={() => aiApi.staffUserSummary(userId)}
        />
      )}
    </div>
  )
}
