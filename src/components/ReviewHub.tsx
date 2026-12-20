import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Eye, Handshake, MessageSquare, Pencil, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { aiApi, exchangesApi } from '../api/endpoints'
import type { ExchangeRequest, LowRatingReason, Review, ReviewMediationReason } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { useAiEnabled } from '../lib/aiStatus'
import { errorMessage } from '../lib/errors'
import { formatDateTime, timeAgo } from '../lib/format'
import {
  DEAL_KIND_HINTS,
  DEAL_KIND_LABELS,
  isAboutTheItem,
  LOW_RATING_REASON_LABELS,
  MEDIATION_REASON_LABELS,
  MIN_LOW_RATING_COMMENT,
  reviewEditRules,
  reviewInputProblem,
} from '../lib/reviews'
import { AiInsightCard } from './AiInsightCard'
import { Badge, Button, ErrorBox, Select, Spinner, Stars, TextArea } from './ui'

/** Small labels on a review: how the deal was verified, edited, settled, being looked at. */
export function ReviewBadges({ review }: { review: Review }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <Badge tone={review.dealKind === 'VIA_CAMPUSFLOW' ? 'emerald' : 'slate'} className="!py-0 text-[11px]">
        <span title={DEAL_KIND_HINTS[review.dealKind]}>{DEAL_KIND_LABELS[review.dealKind]}</span>
      </Badge>
      {review.lowRatingReason && (
        <Badge tone="rose" className="!py-0 text-[11px]">
          {LOW_RATING_REASON_LABELS[review.lowRatingReason]}
        </Badge>
      )}
      {review.editedAt && (
        <Badge className="!py-0 text-[11px]">
          <span title={`Sửa lúc ${formatDateTime(review.editedAt)}`}>Đã sửa</span>
        </Badge>
      )}
      {review.resolvedAt && (
        <Badge tone="emerald" className="!py-0 text-[11px]">
          <CheckCircle2 size={11} /> Đã được giải quyết
        </Badge>
      )}
      {review.underReview && (
        <Badge tone="amber" className="!py-0 text-[11px]">
          <Eye size={11} /> Đang được xem xét
        </Badge>
      )}
    </span>
  )
}

/**
 * Everything about the reviews of a finished deal: writing and later updating your own review,
 * answering the one you received, talking it over privately, and asking the team to mediate.
 */
export function ReviewHub({ request, meId, counterpartName }: { request: ExchangeRequest; meId: number; counterpartName: string }) {
  const reviews = useQuery({ queryKey: ['deal-reviews', request.id], queryFn: () => exchangesApi.reviews(request.id) })
  if (reviews.isPending) return <Spinner />
  if (reviews.isError) return <ErrorBox message={errorMessage(reviews.error)} />

  const mine = reviews.data.find((review) => review.reviewer.id === meId)
  const theirs = reviews.data.find((review) => review.reviewee.id === meId)
  const meIsReceiver = request.requester.id === meId
  return (
    <div className="space-y-4 border-t border-line pt-4">
      {mine ? (
        <MyReview review={mine} counterpartName={counterpartName} meIsReceiver={meIsReceiver} />
      ) : (
        <ReviewEditor requestId={request.id} counterpartName={counterpartName} meIsReceiver={meIsReceiver} />
      )}
      {theirs && <ReceivedReview review={theirs} />}
    </div>
  )
}

function useRefreshReviews(requestId: number) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['deal-reviews', requestId] })
}

/** Writes a new review, or changes an existing one within its rules. */
function ReviewEditor({
  requestId,
  counterpartName,
  meIsReceiver,
  existing,
  onClose,
}: {
  requestId: number
  counterpartName: string
  meIsReceiver: boolean
  existing?: Review
  onClose?: () => void
}) {
  const refresh = useRefreshReviews(requestId)
  const rules = existing ? reviewEditRules(existing) : null
  const minRating = rules?.minRating ?? 1
  const [rating, setRating] = useState(existing?.rating ?? 5)
  const [comment, setComment] = useState(existing?.comment ?? '')
  const [reason, setReason] = useState<LowRatingReason | null>(existing?.lowRatingReason ?? null)
  const [touched, setTouched] = useState(false)
  const problem = reviewInputProblem(rating, comment, reason)
  const { user } = useAuth()
  const coachOn = useAiEnabled() && Boolean(user?.verified)
  const submit = useMutation({
    mutationFn: () => {
      const input = { rating, comment: comment.trim() || null, lowRatingReason: rating <= 2 ? reason : null }
      return existing ? exchangesApi.updateReview(existing.id, input) : exchangesApi.review(requestId, input)
    },
    onSuccess: () => {
      toast.success(existing ? 'Đã cập nhật đánh giá' : 'Cảm ơn bạn đã đánh giá!')
      void refresh()
      onClose?.()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">{existing ? 'Sửa đánh giá' : `Đánh giá ${counterpartName}`}</p>
      <Stars value={rating} onChange={(value) => setRating(Math.max(minRating, value))} size={28} />
      {existing && minRating > 1 && (
        <p className="text-xs text-slate-500">Đánh giá này giờ chỉ có thể nâng sao (tối thiểu {minRating} sao).</p>
      )}
      {rating <= 2 && (
        <Select
          label="Bạn gặp vấn đề gì?"
          value={reason ?? ''}
          onChange={(event) => setReason((event.target.value || null) as LowRatingReason | null)}
        >
          <option value="">Chọn vấn đề...</option>
          {(Object.entries(LOW_RATING_REASON_LABELS) as [LowRatingReason, string][]).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      )}
      <TextArea
        rows={3}
        maxLength={1000}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        hint={rating <= 2 ? `Tối thiểu ${MIN_LOW_RATING_COMMENT} ký tự. Hãy kể sự việc, tránh lời lẽ xúc phạm.` : undefined}
        placeholder={rating <= 2 ? 'Chuyện gì đã xảy ra? Người kia có thể nhắn để giải quyết với bạn.' : 'Đúng hẹn, đồ đúng mô tả, thân thiện...'}
      />
      {rating <= 2 && meIsReceiver && isAboutTheItem(reason) && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Nếu đồ có vấn đề, hãy bấm "Báo vấn đề" ở giao dịch để ban quản trị hỗ trợ. Đánh giá chê món đồ mà chưa từng báo vấn đề sẽ
          được ban quản trị lưu ý khi xem xét.
        </p>
      )}
      {rating <= 2 && !existing && (
        <p className="text-xs text-slate-500">
          Sau khi đăng, hai bạn có thể nhắn riêng để giải quyết. Nếu được giải quyết, bạn có thể nâng sao trong 30 ngày.
        </p>
      )}
      {touched && problem && <ErrorBox message={problem} />}
      {coachOn && comment.trim().length >= 5 && (
        <AiInsightCard
          key={`${rating}-${comment}`}
          title="AI góp ý trước khi gửi"
          description="AI xem đánh giá của bạn đã rõ ràng, công bằng và không xúc phạm chưa, rồi gợi ý cách viết lại."
          buttonLabel="Nhờ AI góp ý"
          load={() => aiApi.reviewCoach({ rating, comment: comment.trim(), lowRatingReason: rating <= 2 ? reason : null })}
        />
      )}
      <div className="flex justify-end gap-2">
        {onClose && (
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
        )}
        <Button
          loading={submit.isPending}
          onClick={() => {
            setTouched(true)
            if (!problem) submit.mutate()
          }}
        >
          {existing ? 'Lưu thay đổi' : 'Gửi đánh giá'}
        </Button>
      </div>
    </div>
  )
}

function ReviewBody({ review, title }: { review: Review; title: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-medium">{title}</p>
        <Stars value={review.rating} size={14} />
        <span className="text-xs text-slate-400">{timeAgo(review.createdAt)}</span>
      </div>
      <ReviewBadges review={review} />
      {review.comment && <p className="whitespace-pre-line text-sm text-slate-700">{review.comment}</p>}
      {review.reply && (
        <div className="rounded-xl border-l-4 border-brand-300 bg-brand-50/50 px-3 py-2 text-sm">
          <p className="text-xs font-semibold text-brand-700">Phản hồi của người được đánh giá</p>
          <p className="mt-0.5 whitespace-pre-line text-slate-700">{review.reply}</p>
        </div>
      )}
    </div>
  )
}

function MyReview({ review, counterpartName, meIsReceiver }: { review: Review; counterpartName: string; meIsReceiver: boolean }) {
  const refresh = useRefreshReviews(review.exchangeRequestId)
  const [editing, setEditing] = useState(false)
  const rules = reviewEditRules(review)
  const resolve = useMutation({
    mutationFn: () => exchangesApi.resolveReview(review.id),
    onSuccess: () => {
      toast.success('Đã đánh dấu đã được giải quyết')
      void refresh()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  if (review.hidden) {
    return <p className="rounded-xl bg-mist px-4 py-3 text-sm text-slate-600">Đánh giá của bạn đã bị ban quản trị ẩn.</p>
  }
  if (editing) {
    return (
      <ReviewEditor
        requestId={review.exchangeRequestId}
        counterpartName={counterpartName}
        meIsReceiver={meIsReceiver}
        existing={review}
        onClose={() => setEditing(false)}
      />
    )
  }
  return (
    <div className="space-y-3">
      <ReviewBody review={review} title="Đánh giá của bạn" />
      <div className="flex flex-wrap gap-2">
        {rules.canEdit && (
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            <Pencil size={14} /> Sửa đánh giá ({review.editsLeft} lần còn lại)
          </Button>
        )}
        {!review.resolvedAt && review.rating <= 3 && (
          <Button
            size="sm"
            variant="secondary"
            loading={resolve.isPending}
            onClick={() =>
              window.confirm(
                `Xác nhận vấn đề với ${counterpartName} đã được giải quyết? Sau đó đánh giá chỉ có thể nâng sao, không hạ được.`,
              ) && resolve.mutate()
            }
          >
            <Handshake size={14} /> Đã được giải quyết
          </Button>
        )}
      </div>
      {review.editableUntil && rules.canEdit && (
        <p className="text-xs text-slate-500">Có thể sửa đến {formatDateTime(review.editableUntil)}.</p>
      )}
      {review.rating <= 3 && <ReviewThread review={review} meIsWriter />}
    </div>
  )
}

function ReceivedReview({ review }: { review: Review }) {
  const refresh = useRefreshReviews(review.exchangeRequestId)
  const [reply, setReply] = useState('')
  const send = useMutation({
    mutationFn: () => exchangesApi.replyToReview(review.id, reply.trim()),
    onSuccess: () => {
      toast.success('Đã trả lời đánh giá')
      void refresh()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <div className="space-y-3 rounded-2xl border border-line p-4">
      <ReviewBody review={review} title={`${review.reviewer.fullName} đánh giá bạn`} />
      {!review.reply && (
        <div className="space-y-2">
          <TextArea rows={2} maxLength={1000} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Trả lời công khai (chỉ một lần, không sửa được)..." />
          <div className="flex justify-end">
            <Button size="sm" variant="secondary" loading={send.isPending} disabled={!reply.trim()} onClick={() => send.mutate()}>
              Trả lời công khai
            </Button>
          </div>
        </div>
      )}
      {review.rating <= 3 && (
        <>
          <ReviewThread review={review} meIsWriter={false} />
          <MediationForm review={review} />
        </>
      )}
    </div>
  )
}

/** "Giải quyết với người đánh giá": a private thread between the two sides about one review. */
function ReviewThread({ review, meIsWriter }: { review: Review; meIsWriter: boolean }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const queryClient = useQueryClient()
  const messages = useQuery({
    queryKey: ['review-messages', review.id],
    queryFn: () => exchangesApi.reviewMessages(review.id),
    enabled: open,
  })
  const send = useMutation({
    mutationFn: () => exchangesApi.sendReviewMessage(review.id, text.trim()),
    onSuccess: () => {
      setText('')
      void queryClient.invalidateQueries({ queryKey: ['review-messages', review.id] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const other = meIsWriter ? review.reviewee.fullName : review.reviewer.fullName

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-800">
        <MessageSquare size={15} /> {meIsWriter ? `Giải quyết với ${other}` : 'Giải quyết với người đánh giá'}
      </button>
    )
  }
  return (
    <div className="space-y-2 rounded-xl bg-mist p-3">
      <p className="text-xs text-slate-500">
        Tin nhắn riêng giữa hai bạn về đánh giá này. Hai bên tự thỏa thuận cách giải quyết; CampusFlow chỉ ghi nhận "Đã được giải quyết".
        Không chuyển tiền để đổi lấy đánh giá. Nếu một bên nhờ ban quản trị, ban quản trị có thể đọc các tin này.
      </p>
      {messages.isPending ? (
        <Spinner />
      ) : messages.isError ? (
        <ErrorBox message={errorMessage(messages.error)} />
      ) : messages.data.length === 0 ? (
        <p className="text-sm text-slate-500">Chưa có tin nhắn.</p>
      ) : (
        <ul className="max-h-64 space-y-2 overflow-y-auto">
          {messages.data.map((message) => (
            <li key={message.id} className="rounded-lg bg-white px-3 py-2 text-sm dark:bg-slate-900">
              <p className="text-xs font-semibold text-slate-600">
                {message.senderName} · {timeAgo(message.createdAt)}
              </p>
              <p className="whitespace-pre-line">{message.content}</p>
            </li>
          ))}
        </ul>
      )}
      <TextArea rows={2} maxLength={1000} value={text} onChange={(event) => setText(event.target.value)} placeholder={`Nhắn cho ${other}...`} />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Thu gọn
        </Button>
        <Button size="sm" loading={send.isPending} disabled={!text.trim()} onClick={() => send.mutate()}>
          Gửi
        </Button>
      </div>
    </div>
  )
}

/** "Nhờ ban quản trị": for the reviewed person when talking it over does not work. */
function MediationForm({ review }: { review: Review }) {
  const refresh = useRefreshReviews(review.exchangeRequestId)
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<ReviewMediationReason>('FALSE_REVIEW')
  const [message, setMessage] = useState('')
  const submit = useMutation({
    mutationFn: () => exchangesApi.requestReviewMediation(review.id, reason, message.trim()),
    onSuccess: () => {
      toast.success('Đã gửi cho ban quản trị. Đánh giá sẽ hiện nhãn "Đang được xem xét".')
      setOpen(false)
      void refresh()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  if (review.underReview) {
    return <p className="text-xs text-amber-700">Ban quản trị đang xem xét đánh giá này.</p>
  }
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-ink">
        <ShieldAlert size={15} /> Nhờ ban quản trị
      </button>
    )
  }
  return (
    <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
      <Select label="Vấn đề" value={reason} onChange={(event) => setReason(event.target.value as ReviewMediationReason)}>
        {(Object.entries(MEDIATION_REASON_LABELS) as [ReviewMediationReason, string][]).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <TextArea
        rows={3}
        maxLength={1000}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        hint="Tối thiểu 10 ký tự. Ban quản trị sẽ xem giao dịch, đánh giá và tin nhắn giữa hai bạn."
        placeholder={reason === 'EXTORTION' ? 'Người kia yêu cầu gì? Khi nào?' : 'Vì sao đánh giá này chưa đúng?'}
      />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Hủy
        </Button>
        <Button size="sm" loading={submit.isPending} disabled={message.trim().length < 10} onClick={() => submit.mutate()}>
          Gửi ban quản trị
        </Button>
      </div>
    </div>
  )
}
