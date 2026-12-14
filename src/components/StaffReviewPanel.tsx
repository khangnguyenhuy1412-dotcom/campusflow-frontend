import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, History, MessageSquare, Scale } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { aiApi, moderationApi } from '../api/endpoints'
import { useAiEnabled } from '../lib/aiStatus'
import { errorMessage } from '../lib/errors'
import { formatDateTime } from '../lib/format'
import { DEAL_KIND_HINTS, DEAL_KIND_LABELS } from '../lib/reviews'
import { AiInsightCard } from './AiInsightCard'
import { ReviewBadges } from './ReviewHub'
import { Badge, Button, ErrorBox, Skeleton } from './ui'

/**
 * What a moderator needs to judge a disputed review: automatic flags, earlier versions, the writer's
 * reviewing habits, the private thread between the two sides (read is audited) and the weight switch.
 * The flags are hints for a human decision, never proof.
 */
export function StaffReviewPanel({ reviewId }: { reviewId: number }) {
  const queryClient = useQueryClient()
  const [showThread, setShowThread] = useState(false)
  const aiOn = useAiEnabled()
  const detail = useQuery({ queryKey: ['staff-review', reviewId], queryFn: () => moderationApi.review(reviewId) })
  const thread = useQuery({
    queryKey: ['staff-review-thread', reviewId],
    queryFn: () => moderationApi.reviewMessages(reviewId),
    enabled: showThread,
  })
  const weight = useMutation({
    mutationFn: (reduced: boolean) => {
      const note = window.prompt(reduced ? 'Lý do giảm trọng số (ghi vào nhật ký):' : 'Lý do khôi phục trọng số:')
      if (note === null) return Promise.resolve(false)
      return moderationApi.setReviewWeight(reviewId, reduced, note.trim() || null).then(() => true)
    },
    onSuccess: (changed) => {
      if (!changed) return
      toast.success('Đã cập nhật trọng số; điểm uy tín được tính lại')
      void queryClient.invalidateQueries({ queryKey: ['staff-review', reviewId] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  if (detail.isPending) return <Skeleton className="h-24" />
  if (detail.isError) return <ErrorBox message={errorMessage(detail.error)} />
  const data = detail.data
  const review = data.review
  const lowShare = data.reviewsGiven > 0 ? Math.round((data.lowRatingsGiven / data.reviewsGiven) * 100) : 0
  const harshReviewer = data.reviewsGiven >= 3 && lowShare >= 60

  return (
    <section className="space-y-3 rounded-2xl border border-line p-4 text-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Chi tiết đánh giá</p>
      <ReviewBadges review={review} />
      <p className="text-slate-600">
        <Scale size={14} className="mr-1 inline" />
        {DEAL_KIND_LABELS[review.dealKind]}: {DEAL_KIND_HINTS[review.dealKind]} Trọng số hiện tại: <b>{data.weight}</b>
        {data.weightReduced && ' (đã bị giảm)'}
      </p>

      <div className="flex flex-wrap gap-1.5">
        {data.suspectedRetaliation && (
          <Badge tone="rose">
            <AlertTriangle size={12} /> Nghi trả đũa: chê ngay sau khi bị chê
          </Badge>
        )}
        {data.contradictsDeal && (
          <Badge tone="amber">
            <AlertTriangle size={12} /> Chê món đồ nhưng đã xác nhận nhận và chưa từng báo vấn đề
          </Badge>
        )}
        {harshReviewer && (
          <Badge tone="amber">
            <AlertTriangle size={12} /> Người hay chê: {data.lowRatingsGiven}/{data.reviewsGiven} đánh giá 1-2 sao
          </Badge>
        )}
        {!data.suspectedRetaliation && !data.contradictsDeal && !harshReviewer && <Badge>Không có cờ tự động</Badge>}
      </div>
      <p className="text-xs text-slate-500">
        Người viết đã viết {data.reviewsGiven} đánh giá, {data.lowRatingsGiven} trong số đó là 1-2 sao. Các cờ chỉ là gợi ý, hãy xem bằng chứng
        trước khi quyết định.
      </p>

      {data.edits.length > 0 && (
        <div className="space-y-1">
          <p className="flex items-center gap-1 font-medium">
            <History size={14} /> Lịch sử sửa ({data.edits.length})
          </p>
          <ul className="space-y-1">
            {data.edits.map((edit) => (
              <li key={edit.editedAt} className="rounded-lg bg-mist px-3 py-1.5">
                <span className="text-xs text-slate-500">{formatDateTime(edit.editedAt)}: </span>
                {edit.oldRating}★ → {edit.newRating}★
                {edit.oldComment && <span className="block text-xs text-slate-600">Trước đó: {edit.oldComment}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-2">
        {!showThread ? (
          <Button size="sm" variant="secondary" onClick={() => setShowThread(true)} disabled={data.messageCount === 0}>
            <MessageSquare size={14} /> Đọc tin nhắn giữa hai bên ({data.messageCount}) — sẽ ghi nhật ký
          </Button>
        ) : thread.isPending ? (
          <Skeleton className="h-16" />
        ) : thread.isError ? (
          <ErrorBox message={errorMessage(thread.error)} />
        ) : (
          <ul className="max-h-64 space-y-1.5 overflow-y-auto">
            {thread.data.map((message) => (
              <li key={message.id} className="rounded-lg bg-mist px-3 py-1.5">
                <p className="text-xs font-semibold text-slate-600">
                  {message.senderName}
                  {message.senderId === review.reviewer.id ? ' (người viết)' : ' (người được đánh giá)'} · {formatDateTime(message.createdAt)}
                </p>
                <p className="whitespace-pre-line">{message.content}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {aiOn && (
        <AiInsightCard
          title="AI phân tích đánh giá"
          description="AI đọc đánh giá, lịch sử sửa, giao dịch và tin nhắn riêng giữa hai bên (việc đọc được ghi nhật ký) để tìm dấu hiệu tống tiền, trả đũa và gợi ý lựa chọn."
          buttonLabel="Phân tích bằng AI"
          load={() => aiApi.reviewAnalysis(reviewId)}
        />
      )}

      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        <Button size="sm" variant="secondary" loading={weight.isPending} onClick={() => weight.mutate(!data.weightReduced)}>
          {data.weightReduced ? 'Khôi phục trọng số' : 'Giữ đánh giá nhưng giảm trọng số (×0.25)'}
        </Button>
      </div>
    </section>
  )
}
