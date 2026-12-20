import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Clock, Handshake, Mail, MessageCircle, PackageCheck, Phone, Repeat2, ShieldCheck, Sparkles, Truck, X } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { assetUrl } from '../api/client'
import { chatApi, exchangesApi } from '../api/endpoints'
import type { ExchangeRequest, ItemSummary } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { ExchangeStatusBadge } from '../components/ExchangeStatusBadge'
import { DealProblemButton } from '../components/DealProblemButton'
import { DisputePanel, EvidencePanel } from '../components/DisputePanels'
import { MeetupPanel } from '../components/MeetupPanel'
import { NegotiationPanel } from '../components/NegotiationPanel'
import { PaymentPanel } from '../components/PaymentPanel'
import { ReturnChoice, ReturnPanel } from '../components/ReturnPanel'
import { ReviewHub } from '../components/ReviewHub'
import { ShippingPanel } from '../components/ShippingPanel'
import { CounterpartTrust } from '../components/TrustCard'
import { Avatar, Button, Card, ErrorBox, Spinner } from '../components/ui'
import { useAiEnabled } from '../lib/aiStatus'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { formatDateTime, formatPrice, priceLabel, timeAgo } from '../lib/format'
import { askAssistant } from '../lib/studentAssistant'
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

const MEETUP_STEPS = ['Gửi yêu cầu', 'Được chấp nhận', 'Gặp & bàn giao', 'Hoàn tất']
const SHIPPING_STEPS = ['Gửi yêu cầu', 'Được chấp nhận', 'Đã thanh toán', 'Đang giao', 'Hoàn tất']
const GIFT_SHIPPING_STEPS = ['Gửi yêu cầu', 'Được chấp nhận', 'Đang giao', 'Hoàn tất']

function stepsOf(request: ExchangeRequest): string[] {
  if (request.deliveryMethod !== 'SHIPPING') return MEETUP_STEPS
  return request.item.itemType === 'SALE' ? SHIPPING_STEPS : GIFT_SHIPPING_STEPS
}

function stepOf(request: ExchangeRequest): number {
  if (request.deliveryMethod === 'SHIPPING' && request.item.itemType !== 'SALE') {
    if (request.status === 'COMPLETED') return 4
    if (request.status === 'ACCEPTED') return request.shippedAt ? 3 : 2
    return 1
  }
  if (request.deliveryMethod === 'SHIPPING') {
    if (request.status === 'COMPLETED') return 5
    if (request.status === 'ACCEPTED') return request.shippedAt ? 4 : request.paidAt ? 3 : 2
    return 1
  }
  if (request.status === 'COMPLETED') return 4
  if (request.status === 'ACCEPTED') return request.deliveredAt ? 3 : 2
  return 1
}

function ExchangeView({ request }: { request: ExchangeRequest }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isOwner = request.owner.id === user?.id
  const counterpart = isOwner ? request.requester : request.owner
  const closed = request.status === 'REJECTED' || request.status === 'CANCELLED'
  const shipping = request.deliveryMethod === 'SHIPPING'
  const steps = stepsOf(request)

  const update = (updated: ExchangeRequest) => {
    queryClient.setQueryData(['exchanges', 'detail', request.id], updated)
    void queryClient.invalidateQueries({ queryKey: ['exchanges'] })
    void queryClient.invalidateQueries({ queryKey: ['item', request.item.id] })
    void queryClient.invalidateQueries({ queryKey: ['payment', request.id] })
    void queryClient.invalidateQueries({ queryKey: ['wallet'] })
    if (updated.status === 'COMPLETED') {
      // Badges, profile numbers and rankings count finished deals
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
    // Either side opens the same conversation; the seller can write first to someone who sent a request
    mutationFn: () => chatApi.startForRequest(request.id),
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
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 rounded-full bg-mist px-3 py-1 text-xs font-medium text-slate-600">
              {shipping ? <Truck size={14} /> : <Handshake size={14} />} {shipping ? 'Giao qua ship' : 'Gặp trực tiếp'}
            </span>
            <ExchangeStatusBadge status={request.status} />
          </div>
        </div>

        {!closed && (
          <ol className={cn('exchange-progress mt-6 grid gap-2', steps.length === 5 ? 'grid-cols-5' : 'grid-cols-4')} aria-label="Tiến trình giao dịch">
            {steps.map((label, index) => {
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

        <div className="mt-6 flex items-start gap-3 rounded-2xl bg-mist p-4">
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


      {request.status === 'PENDING' && shipping && isOwner && (
        <Card className="space-y-3">
          <h2 className="flex items-center gap-2 font-semibold">
            <Truck size={18} className="text-brand-600" /> {counterpart.fullName} muốn nhận qua ship
          </h2>
          {request.shippingAddress && <p className="whitespace-pre-line rounded-xl bg-mist p-3 text-sm">{request.shippingAddress}</p>}
          <p className="text-sm text-slate-600">
            Người mua thanh toán giá món đồ online trước; bạn gửi hàng sau khi thấy đã thanh toán, chọn hình thức người nhận trả phí ship.
          </p>
        </Card>
      )}

      {(request.status === 'PENDING' || request.status === 'ACCEPTED') && (
        <CounterpartTrust exchangeId={request.id} name={counterpart.fullName} load={() => exchangesApi.counterpartTrust(request.id)} />
      )}

      {request.status === 'PENDING' && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {isOwner ? `Chấp nhận để chia sẻ thông tin liên hệ với ${counterpart.fullName}. Các yêu cầu khác cho món này sẽ tự bị từ chối.` : 'Đang chờ người đăng phản hồi.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="soft" loading={startChat.isPending} onClick={() => startChat.mutate()}>
              <MessageCircle size={16} /> {isOwner ? 'Nhắn người mua' : 'Nhắn người đăng'}
            </Button>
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

      {shipping && request.status !== 'PENDING' && request.status !== 'REJECTED' && (
        <ShippingPanel request={request} isOwner={isOwner} onUpdate={update} />
      )}

      {request.status === 'ACCEPTED' && !shipping && <MeetupPanel request={request} />}

      {(request.status === 'ACCEPTED' || request.status === 'COMPLETED') && <EvidencePanel request={request} isOwner={isOwner} />}

      {request.status === 'COMPLETED' && <DisputePanel request={request} isOwner={isOwner} />}

      {request.status === 'ACCEPTED' && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="space-y-4">
            <h2 className="display-title text-2xl">{shipping ? 'Liên hệ' : 'Liên hệ để hẹn gặp'}</h2>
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
            <Button variant="soft" className="w-full" loading={startChat.isPending} onClick={() => startChat.mutate()}>
              <MessageCircle size={16} /> {isOwner ? 'Nhắn người mua' : 'Nhắn tin'}
            </Button>
            {/* Once the parcel left, the buyer returns it or reports a problem instead of cancelling */}
            {!(request.shippedAt && !isOwner) && !request.itemReturn && (
              <button
                onClick={() =>
                  window.confirm(
                    (request.paidAt
                      ? 'Hủy giao dịch? Món đồ sẽ mở lại cho người khác và tiền đã trả được hoàn cho người mua.'
                      : 'Hủy giao dịch đã chấp nhận? Món đồ sẽ mở lại cho người khác.') +
                      '\n\nHủy sau khi đã chốt bị tính là một lần bùng hàng (người giao dịch sau sẽ thấy). Nếu bên kia có lỗi, hãy bấm "Báo vấn đề" trước khi hủy để không bị tính.',
                  ) && action.mutate(() => exchangesApi.cancel(request.id))
                }
                className="text-sm text-slate-500 hover:text-rose-600"
              >
                Hủy giao dịch
              </button>
            )}
          </Card>
          {request.itemReturn ? (
            <ReturnPanel request={request} isOwner={isOwner} onDone={update} />
          ) : isOwner ? (
            !shipping && <GiverHandover request={request} onDone={update} />
          ) : (
            (!shipping || request.shippedAt) && <ReceiverHandover request={request} onDone={update} />
          )}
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
                {request.receiverConfirmed
                  ? `${request.requester.fullName} đã xác nhận nhận được đồ.`
                  : request.receiverObjected
                    ? 'Ban quản trị đã hoàn tất giao dịch sau khi xem xét vấn đề được báo.'
                    : `Tự hoàn tất vì người nhận không phản hồi trong ${shipping ? '7 ngày sau khi hàng được gửi' : '3 ngày sau khi được báo đã giao'}.`}
              </p>
            </div>
            {request.receiverConfirmed && (
              <span className="ml-auto flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                <ShieldCheck size={14} /> Đã xác minh
              </span>
            )}
          </div>
          {user && <ReviewHub request={request} meId={user.id} counterpartName={counterpart.fullName} />}
        </Card>
      )}

      {(request.status === 'ACCEPTED' || request.status === 'COMPLETED' || request.status === 'CANCELLED') && <DealProblemButton request={request} />}

      <AskAiAboutDeal requestId={request.id} />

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
    <Link to={`/items/${item.id}`} className="flex items-center gap-3 rounded-2xl border border-line p-3 transition hover:border-brand-200">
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

/** How long the receiver has to answer a "delivered" mark before the deal completes by itself. */
const CONFIRM_WINDOW_MS = 3 * 24 * 60 * 60 * 1000

function autoCompleteAt(request: ExchangeRequest): string | null {
  if (!request.deliveredAt || request.receiverObjected) return null
  return new Date(new Date(request.deliveredAt).getTime() + CONFIRM_WINDOW_MS).toISOString()
}

/** The giver says the item was handed over; only the receiver can complete the deal. */
function GiverHandover({ request, onDone }: { request: ExchangeRequest; onDone: (updated: ExchangeRequest) => void }) {
  const receiver = request.requester.fullName
  const deadline = autoCompleteAt(request)
  const delivered = useMutation({
    mutationFn: () => exchangesApi.markDelivered(request.id),
    onSuccess: (updated) => {
      toast.success(`Đã báo giao đồ. Chờ ${receiver} xác nhận.`)
      onDone(updated)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <Card className="space-y-4">
      <h2 className="flex items-center gap-2 font-semibold">
        <PackageCheck size={18} className="text-brand-600" /> Bàn giao
      </h2>
      {request.deliveredAt ? (
        <div className="space-y-1 text-sm text-slate-600">
          <p className="flex items-center gap-2 font-medium text-ink">
            <Clock size={16} aria-hidden /> Đang chờ {receiver} xác nhận đã nhận đồ
          </p>
          <p>Bạn báo đã giao lúc {formatDateTime(request.deliveredAt)}.</p>
          <p>
            {deadline
              ? `Nếu ${receiver} không phản hồi, giao dịch tự hoàn tất lúc ${formatDateTime(deadline)}.`
              : `Vì ${receiver} từng báo chưa nhận được, giao dịch chỉ hoàn tất khi họ tự xác nhận.`}
          </p>
        </div>
      ) : (
        <>
          {request.receiverObjected ? (
            <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
              {receiver} báo chưa nhận được đồ. Nhắn tin để hẹn lại; giao xong thì bấm "Đã giao đồ" lần nữa.
            </p>
          ) : (
            <p className="text-sm text-slate-600">
              Trao đồ tận tay rồi bấm "Đã giao đồ". {receiver} sẽ kiểm tra và xác nhận; nếu họ không phản hồi trong 3 ngày, giao dịch tự hoàn tất.
            </p>
          )}
          <Button
            className="w-full"
            loading={delivered.isPending}
            onClick={() => window.confirm(`Bạn đã trao đồ cho ${receiver}?`) && delivered.mutate()}
          >
            <PackageCheck size={16} /> Đã giao đồ
          </Button>
        </>
      )}
    </Card>
  )
}

/**
 * After checking the item the receiver has two choices: accept it (the deal completes and held money
 * goes to the giver) or return it at their own cost. If it never arrived, they say so.
 */
function ReceiverHandover({ request, onDone }: { request: ExchangeRequest; onDone: (updated: ExchangeRequest) => void }) {
  const giver = request.owner.fullName
  const deadline = autoCompleteAt(request)
  const paid = request.item.itemType === 'SALE'
  const received = useMutation({
    mutationFn: () => exchangesApi.confirmReceived(request.id),
    onSuccess: (updated) => {
      toast.success('Đã nhận hàng, giao dịch hoàn tất! Hãy để lại đánh giá nhé.')
      onDone(updated)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const notReceived = useMutation({
    mutationFn: () => exchangesApi.reportNotReceived(request.id),
    onSuccess: (updated) => {
      toast.success(`Đã báo cho ${giver}. Giao dịch sẽ không tự hoàn tất.`)
      onDone(updated)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <Card className="space-y-4">
      <h2 className="flex items-center gap-2 font-semibold">
        <PackageCheck size={18} className="text-brand-600" /> {request.item.itemType === 'SALE' ? 'Nhận hàng hay trả hàng?' : 'Xác nhận đã nhận đồ'}
      </h2>
      {request.deliveredAt ? (
        <div className="space-y-1 rounded-xl bg-mist p-3 text-sm text-slate-700">
          <p className="font-medium text-ink">
            {giver} báo đã giao đồ lúc {formatDateTime(request.deliveredAt)}.
          </p>
          {deadline && <p>Nếu bạn không chọn, lúc {formatDateTime(deadline)} sẽ tính là đã nhận hàng.</p>}
        </div>
      ) : (
        <p className="text-sm text-slate-600">Chỉ bấm khi bạn đã cầm đồ trên tay và kiểm tra xong.</p>
      )}
      <p className="text-xs text-slate-500">
        Kiểm tra kỹ trước khi chọn{request.deliveryMethod === 'SHIPPING' ? ' (nên quay video lúc mở hàng)' : ''}.
        {request.item.itemType === 'SALE'
          ? ' Đã nhận hàng thì không đòi lại tiền được nữa; không ưng thì chọn "Trả hàng" (bạn chịu phí gửi trả).'
          : ' Có vấn đề thì bấm "Báo vấn đề" để ban quản trị hỗ trợ.'}
      </p>
      <Button
        className="w-full"
        loading={received.isPending}
        onClick={() =>
          window.confirm(
            `Nhận món đồ này?${paid ? ' Nếu đã thanh toán online, tiền sẽ được chuyển cho người bán.' : ''} Sau đó không thể trả hàng hay đòi lại tiền.`,
          ) && received.mutate()
        }
      >
        <CheckCircle2 size={16} /> Nhận hàng
      </Button>
      {request.deliveredAt && request.item.itemType === 'SALE' && <ReturnChoice request={request} onDone={onDone} />}
      {request.deliveredAt && (
        <Button
          variant="ghost"
          className="w-full"
          loading={notReceived.isPending}
          onClick={() => window.confirm(`Báo cho ${giver} là bạn chưa nhận được đồ?`) && notReceived.mutate()}
        >
          Chưa nhận được đồ
        </Button>
      )}
    </Card>
  )
}

/** Opens "Trợ lý CampusFlow" with this deal as context: where it stands and what to do next. */
function AskAiAboutDeal({ requestId }: { requestId: number }) {
  const { user } = useAuth()
  const aiOn = useAiEnabled()
  if (!aiOn || !user?.verified) return null
  return (
    <button
      onClick={() => askAssistant(`Giao dịch #${requestId} của mình đang ở bước nào và mình cần làm gì tiếp theo?`)}
      className="flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-800"
    >
      <Sparkles size={15} /> Hỏi AI về giao dịch này
    </button>
  )
}

