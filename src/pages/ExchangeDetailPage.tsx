import { useEscrowCase } from '../hooks/useEscrowCase'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, CheckCircle2, KeyRound, Mail, MessageCircle, Phone, QrCode, Repeat2, ShieldCheck, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ApiError, assetUrl } from '../api/client'
import { chatApi, exchangesApi } from '../api/endpoints'
import type { ExchangeRequest, HandoverCode, ItemSummary } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { ExchangeStatusBadge } from '../components/ExchangeStatusBadge'
import { PartyCase } from '../components/EscrowCase'
import { DisputePanel, EvidencePanel } from '../components/DisputePanels'
import { MeetupPanel } from '../components/MeetupPanel'
import { NegotiationPanel } from '../components/NegotiationPanel'
import { useExchangePayment } from '../hooks/useExchangePayment'
import { PaymentPanel } from '../components/PaymentPanel'
import { Avatar, Button, Card, ErrorBox, Field, Modal, Spinner, Stars, TextArea } from '../components/ui'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { formatPrice, formatTime, priceLabel, timeAgo } from '../lib/format'
import { NotFoundPage } from './NotFoundPage'

export function ExchangeDetailPage() {
  const id = Number(useParams().id)
  const valid = Number.isInteger(id) && id > 0
  const request = useQuery({ queryKey: ['exchanges', 'detail', id], queryFn: () => exchangesApi.get(id), enabled: valid })

  if (!valid) return <NotFoundPage />
  if (request.isPending) return <Spinner />
  if (request.isError) return <ErrorBox message={errorMessage(request.error)} />
  return <ExchangeView request={request.data} />
}

const STEPS = ['Gửi yêu cầu', 'Được chấp nhận', 'Gặp & bàn giao', 'Hoàn tất']

function stepOf(request: ExchangeRequest): number {
  if (request.status === 'COMPLETED') return 4
  if (request.status === 'ACCEPTED') return 2
  return 1
}

function ExchangeView({ request }: { request: ExchangeRequest }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isOwner = request.owner.id === user?.id
  const escrow = useExchangePayment(request).data?.escrow
  const caseQuery = useEscrowCase(request.id, false, !!escrow && ['FROZEN', 'REVIEW', 'REFUNDED', 'RELEASED'].includes(escrow.state))
  const currentCase = caseQuery.data
  const processing = currentCase && currentCase.row.stage !== 'NEW'
  const afterDelivery = !isOwner && (escrow?.state === 'DELIVERED' || escrow?.state === 'REVIEW')
  const counterpart = isOwner ? request.requester : request.owner
  const closed = request.status === 'REJECTED' || request.status === 'CANCELLED'

  const update = (updated: ExchangeRequest) => {
    queryClient.setQueryData(['exchanges', 'detail', request.id], updated)
    void queryClient.invalidateQueries({ queryKey: ['exchanges'] })
    void queryClient.invalidateQueries({ queryKey: ['item', request.item.id] })
    void queryClient.invalidateQueries({ queryKey: ['payment', request.id] })
    void queryClient.invalidateQueries({ queryKey: ['payments'] })
    void queryClient.invalidateQueries({ queryKey: ['sim-wallet'] })
    if (updated.status === 'COMPLETED') {
      for (const participant of [request.owner, request.requester]) {
        for (const key of ['badges', 'profile', 'user-items']) {
          void queryClient.invalidateQueries({ queryKey: [key, participant.id] })
        }
      }
      void queryClient.invalidateQueries({ queryKey: ['me', 'stats'] })
    }
  }
  const action = useMutation({
    mutationFn: (run: () => Promise<ExchangeRequest>) => run(),
    onSuccess: update,
    onError: (error) => toast.error(errorMessage(error)),
  })
  const startChat = useMutation({
    mutationFn: () => chatApi.start(request.item.id),
    onSuccess: (conversation) => navigate(`/chat/${conversation.id}`),
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <div className="exchange-page mx-auto max-w-5xl space-y-6">
      <Link to={`/exchanges${isOwner ? '' : '?tab=sent'}`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} /> Tất cả giao dịch
      </Link>

      <Card className="exchange-overview p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">Giao dịch #{request.id}</p>
            <h1 className="text-xl font-bold text-slate-900">{isOwner ? 'Yêu cầu bạn nhận được' : 'Yêu cầu bạn đã gửi'}</h1>
          </div>
          <ExchangeStatusBadge status={request.status} />
        </div>

        {!closed && (
          <ol className="exchange-progress mt-6 grid grid-cols-4 gap-2" aria-label="Tiến trình giao dịch">
            {STEPS.map((label, index) => {
              const done = index < stepOf(request)
              return (
                <li key={label} aria-current={index === stepOf(request) ? 'step' : undefined} className="flex flex-col gap-2">
                  <span className={cn('flex h-5 items-center text-sm font-semibold tabular-nums', done && 'step-complete')}>
                    {done ? <Check size={17} aria-label="Đã xong" /> : String(index + 1).padStart(2, '0')}
                  </span>
                  <span className={cn('text-xs font-medium', done ? 'text-slate-800' : 'text-slate-400')}>{label}</span>
                </li>
              )
            })}
          </ol>
        )}

        <div className={cn('mt-6 grid gap-3', request.offeredItem && 'sm:grid-cols-[1fr_auto_1fr] sm:items-center')}>
          <ItemTile item={request.item} caption={isOwner ? 'Món của bạn' : 'Món bạn muốn'} />
          {request.offeredItem ? (
            <>
              <Repeat2 className="mx-auto text-amber-500" />
              <ItemTile item={request.offeredItem} caption={isOwner ? 'Món họ đưa ra' : 'Món bạn đưa ra'} />
            </>
          ) : null}
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-md bg-mist p-4">
          <Avatar name={request.requester.fullName} url={request.requester.avatarUrl} size={36} />
          <div className="min-w-0">
            <p className="text-sm">
              <Link to={`/users/${request.requester.id}`} className="font-semibold hover:underline">
                {request.requester.fullName}
              </Link>{' '}
              <span className="text-slate-400">· {timeAgo(request.createdAt)}</span>
            </p>
            <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{request.message || <i className="text-slate-400">Không có lời nhắn</i>}</p>
          </div>
        </div>
      </Card>

      {request.agreedPrice !== null && request.offerBy !== null && request.status !== 'PENDING' && (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Giá đã chốt sau thương lượng: <b>{formatPrice(request.agreedPrice)}</b> (giá đăng {formatPrice(request.item.price)})
        </p>
      )}

      {request.item.itemType === 'SALE' && request.item.price > 0 && request.status !== 'PENDING' && request.status !== 'REJECTED' && (
        <PaymentPanel request={request} isBuyer={!isOwner} />
      )}

      {request.status === 'PENDING' && <NegotiationPanel request={request} isOwner={isOwner} onUpdate={update} />}


      {request.status === 'PENDING' && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {isOwner ? `Chấp nhận để chia sẻ thông tin liên hệ với ${counterpart.fullName}. Các yêu cầu khác cho món này sẽ tự bị từ chối.` : 'Đang chờ người đăng phản hồi.'}
          </p>
          <div className="flex gap-2">
            {isOwner ? (
              <>
                <Button variant="danger" loading={action.isPending} onClick={() => action.mutate(() => exchangesApi.reject(request.id))}>
                  <X size={16} /> Từ chối
                </Button>
                <Button
                  loading={action.isPending}
                  disabled={request.offerBy === 'OWNER'}
                  title={request.offerBy === 'OWNER' ? 'Đang chờ người mua trả lời giá bạn đưa ra' : undefined}
                  onClick={() => action.mutate(() => exchangesApi.accept(request.id))}
                >
                  <Check size={16} /> {request.offerBy === 'REQUESTER' && request.offerPrice !== null ? `Chấp nhận ${formatPrice(request.offerPrice)}` : 'Chấp nhận'}
                </Button>
              </>
            ) : (
              <Button variant="secondary" loading={action.isPending} onClick={() => window.confirm('Hủy yêu cầu này?') && action.mutate(() => exchangesApi.cancel(request.id))}>
                Hủy yêu cầu
              </Button>
            )}
          </div>
        </Card>
      )}

      {request.status === 'ACCEPTED' && !processing && <MeetupPanel request={request} />}

      {caseQuery.isError && <ErrorBox message={errorMessage(caseQuery.error)} />}
      {currentCase && <PartyCase key={request.id} data={currentCase} seller={isOwner} />}
      {(request.status === 'ACCEPTED' || request.status === 'COMPLETED') && <EvidencePanel request={request} isOwner={isOwner} returning={!!currentCase && ['RETURN', 'REFUSED'].includes(currentCase.row.stage)} />}

      {request.status === 'COMPLETED' && currentCase?.row.origin !== 'REVIEW' && !(escrow?.state === 'RELEASED' && !request.handoverVerified) && <DisputePanel request={request} isOwner={isOwner} />}

      {request.status === 'ACCEPTED' && !processing && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="space-y-4">
            <h2 className="display-title text-2xl">Liên hệ để hẹn gặp</h2>
            {request.counterpartContact && (
              <div className="space-y-2 text-sm">
                <p className="font-medium">{request.counterpartContact.fullName}</p>
                <a href={`mailto:${request.counterpartContact.email}`} className="flex items-center gap-2 text-brand-700 hover:underline">
                  <Mail size={16} /> {request.counterpartContact.email}
                </a>
                {request.counterpartContact.phoneNumber && (
                  <a href={`tel:${request.counterpartContact.phoneNumber}`} className="flex items-center gap-2 text-brand-700 hover:underline">
                    <Phone size={16} /> {request.counterpartContact.phoneNumber}
                  </a>
                )}
              </div>
            )}
            {!isOwner && (
              <Button variant="soft" className="w-full" loading={startChat.isPending} onClick={() => startChat.mutate()}>
                <MessageCircle size={16} /> Nhắn tin
              </Button>
            )}
            <button
              onClick={() => window.confirm(afterDelivery ? 'Chuyển yêu cầu hủy cho admin kiểm tra? Tiền vẫn được giữ.' : 'Hủy giao dịch đã chấp nhận? Món đồ sẽ mở lại cho người khác.') && action.mutate(() => exchangesApi.cancel(request.id))}
              className="text-sm text-slate-500 hover:text-rose-600"
            >
              {afterDelivery ? 'Yêu cầu kiểm tra để hủy' : 'Hủy giao dịch'}
            </button>
          </Card>
          {escrow?.state === 'REPORTED' ? <p>Đang chờ xác nhận tiền vào trước khi bàn giao.</p> : isOwner ? <GiverHandover request={request} onDone={update} /> : <ReceiverHandover request={request} onDone={update} />}
        </div>
      )}

      {request.status === 'COMPLETED' && (
        <Card className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 />
            </span>
            <div>
              <p className="font-semibold">Giao dịch hoàn tất</p>
              <p className="text-sm text-slate-500">
                {request.handoverVerified ? 'Đã xác nhận bằng mã bàn giao tại buổi gặp.' : currentCase?.row.origin === 'REVIEW' ? 'Admin đã xác minh bàn giao qua hồ sơ.' : 'Người đăng đã xác nhận hoàn tất.'}
              </p>
            </div>
            {request.handoverVerified && (
              <span className="ml-auto flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                <ShieldCheck size={14} /> Đã xác minh
              </span>
            )}
          </div>
          <ReviewForm request={request} counterpartName={counterpart.fullName} />
        </Card>
      )}

      {closed && (
        <Card>
          <p className="text-sm text-slate-600">
            {request.status === 'REJECTED' ? 'Yêu cầu này đã bị từ chối.' : 'Giao dịch này đã bị hủy.'}{' '}
            <Link to="/" className="font-medium text-brand-600">
              Tìm món khác →
            </Link>
          </p>
        </Card>
      )}
    </div>
  )
}

function ItemTile({ item, caption }: { item: ItemSummary; caption: string }) {
  return (
    <Link to={`/items/${item.id}`} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 transition hover:border-brand-200">
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
        {item.thumbnailUrl && <img src={assetUrl(item.thumbnailUrl) ?? undefined} alt="" className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-400">{caption}</p>
        <p className="line-clamp-2 text-sm font-medium">{item.title}</p>
        <p className="text-sm font-semibold text-brand-700">{priceLabel(item.itemType, item.price)}</p>
      </div>
    </Link>
  )
}

/** The giver shows a QR / short code at the meetup; the receiver enters it to confirm. */
function GiverHandover({ request, onDone }: { request: ExchangeRequest; onDone: (updated: ExchangeRequest) => void }) {
  const [code, setCode] = useState<HandoverCode | null>(null)
  const payment = useExchangePayment(request)
  const needsCheck = request.item.itemType === 'SALE' && (request.item.price ?? 0) > 0
  const issue = useMutation({ mutationFn: () => exchangesApi.handoverCode(request.id), onSuccess: setCode, onError: (error) => toast.error(errorMessage(error)) })
  const complete = useMutation({
    mutationFn: () => exchangesApi.complete(request.id),
    onSuccess: (updated) => {
      toast.success(updated.status === 'COMPLETED' ? 'Đã đánh dấu hoàn tất' : 'Đã báo giao. Chờ người mua xác nhận mã.')
      onDone(updated)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <Card className="space-y-4">
      <h2 className="flex items-center gap-2 font-semibold">
        <QrCode size={18} className="text-brand-600" /> Bàn giao tại buổi gặp
      </h2>
      <p className="text-sm text-slate-600">Khi gặp, tạo mã và đưa người nhận quét hoặc nhập. Giao dịch sẽ tự hoàn tất và được đánh dấu “đã xác minh”.</p>
      <Button className="w-full" loading={issue.isPending} onClick={() => issue.mutate()}>
        <KeyRound size={16} /> {code ? 'Tạo mã mới' : 'Tạo mã bàn giao'}
      </Button>
      {payment.data?.escrow && ['HELD','DELIVERED','REVIEW'].includes(payment.data.escrow.state)
        ? payment.data.escrow.state === 'HELD' && <Button variant="secondary" loading={complete.isPending}
          onClick={() => window.confirm('Báo đã giao hàng? Tiền vẫn được giữ đến khi người mua xác nhận mã và hết hạn khiếu nại.') && complete.mutate()}>
          Báo đã giao hàng
        </Button>
        : <button disabled={complete.isPending || (needsCheck && (payment.isPending || payment.isError))} onClick={() => window.confirm('Xác nhận đã giao đồ mà không dùng mã? Lần này sẽ không tính vào huy hiệu.') && complete.mutate()} className="w-full text-center text-sm text-slate-500 hover:text-slate-800">
        Đã giao xong? Đánh dấu hoàn tất không cần mã
      </button>}
      {needsCheck && payment.isError && (
        <button className="text-sm text-brand-700 underline" onClick={() => void payment.refetch()}>Kiểm tra lại trạng thái thanh toán</button>
      )}
      <Modal open={code !== null} onClose={() => setCode(null)} title="Mã bàn giao">
        {code && (
          <div className="space-y-4 text-center">
            <img src={code.qrImage} alt="Mã QR bàn giao" className="mx-auto h-56 w-56 rounded-2xl border border-slate-200 p-2" />
            <p className="font-mono text-4xl font-bold tracking-[0.3em] text-slate-900">{code.code}</p>
            <p className="text-sm text-slate-500">Hết hạn lúc {formatTime(code.expiresAt)}. Chỉ đưa mã khi người nhận đã kiểm tra đồ.</p>
          </div>
        )}
      </Modal>
    </Card>
  )
}

function ReceiverHandover({ request, onDone }: { request: ExchangeRequest; onDone: (updated: ExchangeRequest) => void }) {
  const [code, setCode] = useState('')
  const confirm = useMutation({
    mutationFn: () => exchangesApi.confirmHandover(request.id, code.trim()),
    onSuccess: (updated) => {
      toast.success('Bàn giao thành công! Hãy để lại đánh giá nhé.')
      onDone(updated)
    },
  })
  return (
    <Card className="space-y-4">
      <h2 className="flex items-center gap-2 font-semibold">
        <KeyRound size={18} className="text-brand-600" /> Xác nhận đã nhận đồ
      </h2>
      <p className="text-sm text-slate-600">Kiểm tra món đồ xong, nhập mã người đăng đưa cho bạn (hoặc dán nội dung mã QR).</p>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (code.trim()) confirm.mutate()
        }}
        className="space-y-3"
      >
        <Field
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="VD: K7M2QX"
          maxLength={100}
          autoComplete="off"
          className="text-center font-mono text-lg tracking-[0.25em]"
          aria-label="Mã bàn giao"
        />
        {confirm.isError && <ErrorBox message={errorMessage(confirm.error)} />}
        <Button type="submit" className="w-full" loading={confirm.isPending} disabled={!code.trim()}>
          Xác nhận đã nhận
        </Button>
      </form>
    </Card>
  )
}

function ReviewForm({ request, counterpartName }: { request: ExchangeRequest; counterpartName: string }) {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const revieweeId = user?.id === request.owner.id ? request.requester.id : request.owner.id
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [done, setDone] = useState(false)
  const submit = useMutation({
    mutationFn: () => exchangesApi.review(request.id, rating, comment.trim() || null),
    onSuccess: () => {
      setDone(true)
      for (const key of ['badges', 'profile', 'user-reviews']) {
        void queryClient.invalidateQueries({ queryKey: [key, revieweeId] })
      }
      toast.success('Cảm ơn bạn đã đánh giá!')
    },
    onError: (error) => {
      // Already reviewed earlier (e.g. from another device): treat as done
      if (error instanceof ApiError && error.status === 409) setDone(true)
    },
  })

  if (done) return <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Bạn đã đánh giá giao dịch này.</p>
  return (
    <div className="space-y-3 border-t border-slate-100 pt-4">
      <p className="text-sm font-medium">Đánh giá {counterpartName}</p>
      <Stars value={rating} onChange={setRating} size={28} />
      <TextArea rows={3} maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Đúng hẹn, đồ đúng mô tả, thân thiện..." />
      {submit.isError && <ErrorBox message={errorMessage(submit.error)} />}
      <div className="flex justify-end">
        <Button loading={submit.isPending} onClick={() => submit.mutate()}>
          Gửi đánh giá
        </Button>
      </div>
    </div>
  )
}
