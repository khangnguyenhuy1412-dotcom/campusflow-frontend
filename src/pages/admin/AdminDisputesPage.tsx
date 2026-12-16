import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ExternalLink, Eye, FileWarning, MessageCircle, Scale, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { assetUrl } from '../../api/client'
import { assistantApi, disputesApi, staffSupportApi } from '../../api/endpoints'
import type { Dispute, DisputeStatus, UserSummary } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { CaseDecisionForm } from '../../components/CaseDecisionForm'
import { AskStaffAssistantButton } from '../../components/StaffAssistantChat'
import { EvidenceList } from '../../components/EvidenceList'
import { CaseDigestCard } from '../../components/RiskDigestCards'
import { AttachmentView } from '../../components/MessageAttachment'
import { Pagination } from '../../components/Pagination'
import { Badge, Button, Card, EmptyState, ErrorBox, Modal, PageHeader, Skeleton, Tabs, TextArea } from '../../components/ui'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/errors'
import { formatPrice, timeAgo } from '../../lib/format'
import { DISPUTE_REASON_LABELS, DISPUTE_STATUS_LABELS } from '../../lib/moderation'

type Filter = 'OPEN' | 'ALL'

/** /admin/disputes: complaints after a deal; moderators compare both sides' evidence and decide. */
export function AdminDisputesPage() {
  const [params, setParams] = useSearchParams()
  const filter: Filter = params.get('status') === 'ALL' ? 'ALL' : 'OPEN'
  const page = Number(params.get('page')) || 0
  // Opened directly from a live alert or a support conversation: /admin/disputes?open=12
  const [openId, setOpenId] = useState<number | null>(() => Number(params.get('open')) || null)
  const disputes = useQuery({
    queryKey: ['moderation', 'disputes', filter, page],
    queryFn: () => disputesApi.queue(filter === 'OPEN' ? 'OPEN' : undefined, page),
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <PageHeader title="Khiếu nại giao dịch" subtitle="Hàng giả, không đúng mô tả, hư hỏng… So sánh bằng chứng có dấu thời gian của hai bên rồi ra quyết định." />
      <CaseDigestCard className="mb-4" />
      <div className="mb-5">
        <Tabs<Filter>
          value={filter}
          onChange={(value) => setParams(value === 'OPEN' ? {} : { status: value })}
          tabs={[
            { value: 'OPEN', label: 'Đang chờ xử lý' },
            { value: 'ALL', label: 'Tất cả' },
          ]}
        />
      </div>
      {disputes.isPending ? (
        <Skeleton className="h-40" />
      ) : disputes.isError ? (
        <ErrorBox message={errorMessage(disputes.error)} />
      ) : disputes.data.content.length === 0 ? (
        <EmptyState icon={<Scale size={26} />} title="Không có khiếu nại nào" />
      ) : (
        <>
          <Card className="divide-y divide-slate-100 overflow-hidden p-0">
            {disputes.data.content.map((dispute) => (
              <button key={dispute.id} onClick={() => setOpenId(dispute.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-mist">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <FileWarning size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="rose">{DISPUTE_REASON_LABELS[dispute.reason]}</Badge>
                    <span className="text-xs text-slate-400">
                      #{dispute.id} · {timeAgo(dispute.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-medium">{dispute.item.title}</p>
                  <p className="truncate text-xs text-slate-500">
                    {dispute.buyer.fullName} khiếu nại {dispute.seller.fullName}
                    {dispute.sellerResponse ? ' · người bán đã phản hồi' : ' · chờ người bán phản hồi'}
                  </p>
                </div>
                <Badge tone={dispute.status === 'OPEN' ? 'amber' : 'slate'}>{DISPUTE_STATUS_LABELS[dispute.status]}</Badge>
              </button>
            ))}
          </Card>
          <Pagination page={disputes.data.page} totalPages={disputes.data.totalPages} onChange={(next) => setParams({ ...(filter === 'ALL' ? { status: 'ALL' } : {}), page: String(next) })} />
        </>
      )}
      {openId !== null && <DisputeDetail id={openId} onClose={() => setOpenId(null)} />}
    </div>
  )
}

function DisputeDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const dispute = useQuery({ queryKey: ['moderation', 'dispute', id], queryFn: () => disputesApi.detail(id) })
  const [note, setNote] = useState('')
  const resolve = useMutation({
    mutationFn: (buyerWins: boolean) => disputesApi.resolve(id, buyerWins, note.trim() || null),
    onSuccess: () => {
      toast.success('Đã ra quyết định và thông báo cho hai bên')
      void queryClient.invalidateQueries({ queryKey: ['moderation'] })
      onClose()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const data = dispute.data
  // Nobody decides their own case (the backend refuses it too)
  const involved = Boolean(data && user && (data.buyer.id === user.id || data.seller.id === user.id))

  return (
    <Modal open onClose={onClose} title={`Khiếu nại #${id}`} size="lg">
      {!data ? (
        dispute.isError ? <ErrorBox message={errorMessage(dispute.error)} /> : <Skeleton className="h-60" />
      ) : (
        <div className="space-y-5">
          <section className="flex items-center gap-3 text-sm">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100">
              {data.item.thumbnailUrl && <img src={assetUrl(data.item.thumbnailUrl) ?? undefined} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{data.item.title}</p>
              <p className="text-slate-500">
                {data.item.itemType === 'SALE' ? formatPrice(data.item.price) : 'Không mất phí'} · giao dịch #{data.exchangeRequestId} · bàn giao lúc{' '}
                {data.completedAt ? new Date(data.completedAt).toLocaleString('vi-VN') : '—'}
              </p>
            </div>
            <a href={`/items/${data.item.id}`} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 text-xs font-medium text-brand-600 hover:underline">
              Xem tin công khai <ExternalLink size={13} />
            </a>
          </section>
          <section className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-sky-50 p-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-500">Người mua · {data.buyer.fullName}</p>
              <p className="font-medium">{DISPUTE_REASON_LABELS[data.reason]}</p>
              <p className="whitespace-pre-line text-slate-700">{data.description}</p>
            </div>
            <div className="rounded-xl bg-violet-50 p-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-violet-500">Người bán · {data.seller.fullName}</p>
              <p className="whitespace-pre-line text-slate-700">{data.sellerResponse ?? <i className="text-slate-400">Chưa phản hồi</i>}</p>
            </div>
          </section>
          <section>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Bằng chứng ({data.evidence.length})</p>
            <EvidenceList files={data.evidence} />
          </section>
          <AiSummary disputeId={id} />
          <AskStaffAssistantButton context={{ disputeId: id }} label={`khiếu nại #${id}`} />
          <ContactSides dispute={data} />
          <DealChat disputeId={id} />
          {data.status === 'OPEN' ? (
            involved ? (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                Khiếu nại này liên quan đến chính bạn, nên bạn không thể phân xử. Hãy để quản trị viên khác xử lý.
              </p>
            ) : (
              <section className="space-y-3 border-t border-line pt-4">
                <TextArea label="Ghi chú quyết định (gửi cho cả hai bên)" rows={2} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />
                <FullCase exchangeId={data.exchangeRequestId} onDone={onClose} />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" loading={resolve.isPending && resolve.variables === false} onClick={() => resolve.mutate(false)}>
                    Bác khiếu nại (đúng cho người bán)
                  </Button>
                  <Button loading={resolve.isPending && resolve.variables === true} onClick={() => resolve.mutate(true)}>
                    Chấp nhận khiếu nại (đúng cho người mua)
                  </Button>
                </div>
              </section>
            )
          ) : (
            <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
              {DISPUTE_STATUS_LABELS[data.status]}
              {data.resolutionNote ? ` — ${data.resolutionNote}` : ''}
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}

/** A neutral AI summary of the complaint for the moderator; it never suggests a verdict. Hidden without an API key. */
/** The complete decision (money split, sanctions, listing) for the deal under the complaint. */
function FullCase({ exchangeId, onDone }: { exchangeId: number; onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const deal = useQuery({ queryKey: ['staff-deal', exchangeId], queryFn: () => staffSupportApi.deal(exchangeId), enabled: open })
  return (
    <div className="rounded-xl border border-line">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-3 py-2 text-sm font-semibold">
        <span>Xử lý đầy đủ: chia tiền, xử phạt, gỡ tin...</span>
        <ChevronDown size={16} className={open ? 'rotate-180 transition' : 'transition'} />
      </button>
      {open && (
        <div className="border-t border-line p-3">
          {deal.data ? <CaseDecisionForm deal={deal.data} onDone={onDone} /> : deal.isError ? <ErrorBox message={errorMessage(deal.error)} /> : <Skeleton className="h-40" />}
        </div>
      )}
    </div>
  )
}

function AiSummary({ disputeId }: { disputeId: number }) {
  const aiOn = useQuery({ queryKey: ['assistant', 'status'], queryFn: assistantApi.status, staleTime: Infinity }).data?.enabled ?? false
  const summary = useMutation({
    mutationFn: () => assistantApi.disputeSummary(disputeId),
    onError: (error) => toast.error(errorMessage(error)),
  })
  if (!aiOn) return null
  return (
    <section className="rounded-xl bg-violet-50/70 p-3 text-sm ring-1 ring-violet-100">
      {summary.data ? (
        <>
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-violet-500">
            <Sparkles size={13} /> Tóm tắt bằng AI (chỉ để tham khảo, bạn quyết định)
          </p>
          <p className="whitespace-pre-line text-slate-700">{summary.data.text}</p>
        </>
      ) : (
        <Button size="sm" variant="secondary" loading={summary.isPending} onClick={() => summary.mutate()}>
          <Sparkles size={15} /> Tóm tắt bằng AI (đọc cả tin nhắn giao dịch, có ghi nhật ký)
        </Button>
      )}
    </section>
  )
}

/** Talk to each side separately: one support conversation with the buyer, one with the seller. */
function ContactSides({ dispute }: { dispute: Dispute }) {
  const navigate = useNavigate()
  const tickets = useQuery({ queryKey: ['dispute-tickets', dispute.id], queryFn: () => disputesApi.tickets(dispute.id) })
  const [writingTo, setWritingTo] = useState<UserSummary | null>(null)
  const [message, setMessage] = useState('')
  const send = useMutation({
    mutationFn: (person: UserSummary) =>
      staffSupportApi.open(person.id, `Khiếu nại #${dispute.id}: ${dispute.item.title}`.slice(0, 200), message.trim(), { disputeId: dispute.id }),
    onSuccess: (ticket) => navigate(`/admin/support/${ticket.id}`),
    onError: (error) => toast.error(errorMessage(error)),
  })
  const sides: [string, UserSummary][] = [
    ['Người mua', dispute.buyer],
    ['Người bán', dispute.seller],
  ]

  return (
    <section>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Trao đổi với từng bên</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {sides.map(([label, person]) => {
          const ticket = tickets.data?.find((found) => found.user.id === person.id && found.status === 'OPEN')
          return (
            <div key={person.id} className="flex items-center justify-between gap-2 rounded-xl border border-line p-3 text-sm">
              <div className="min-w-0">
                <p className="text-xs text-slate-400">{label}</p>
                <p className="truncate font-medium">{person.fullName}</p>
              </div>
              {ticket ? (
                <Link to={`/admin/support/${ticket.id}`} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 font-medium text-brand-700 hover:bg-brand-100">
                  <MessageCircle size={15} /> Mở trò chuyện
                  {ticket.unreadCount > 0 && <span className="rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white">{ticket.unreadCount}</span>}
                </Link>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => setWritingTo(person)}>
                  <MessageCircle size={15} /> Nhắn {label.toLowerCase()}
                </Button>
              )}
            </div>
          )
        })}
      </div>
      {writingTo && (
        <div className="mt-3 space-y-2 rounded-xl bg-mist p-3">
          <TextArea
            label={`Tin nhắn cho ${writingTo.fullName} (họ chỉ thấy "Ban quản trị CampusFlow")`}
            rows={3}
            maxLength={2000}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Chào bạn, ban quản trị đang xem khiếu nại về giao dịch này và cần thêm thông tin…"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setWritingTo(null)}>
              Hủy
            </Button>
            <Button size="sm" disabled={!message.trim()} loading={send.isPending} onClick={() => send.mutate(writingTo)}>
              Gửi và mở trò chuyện
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}

/** The buyer-seller chat of the deal, read-only. Loaded only on request because every look is audited. */
function DealChat({ disputeId }: { disputeId: number }) {
  const [show, setShow] = useState(false)
  const chat = useQuery({ queryKey: ['moderation', 'deal-chat', disputeId], queryFn: () => disputesApi.dealChat(disputeId), enabled: show })

  return (
    <section>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Tin nhắn giữa hai bên</p>
      {!show ? (
        <Button size="sm" variant="secondary" onClick={() => setShow(true)}>
          <Eye size={15} /> Xem tin nhắn giao dịch (được ghi vào nhật ký)
        </Button>
      ) : chat.isPending ? (
        <Skeleton className="h-24" />
      ) : chat.isError ? (
        <ErrorBox message={errorMessage(chat.error)} />
      ) : chat.data.length === 0 ? (
        <p className="text-sm text-slate-500">Hai bên không nhắn tin với nhau trên CampusFlow về món này.</p>
      ) : (
        <div className="max-h-80 space-y-2 overflow-y-auto rounded-xl bg-mist p-3">
          {chat.data.map((message) => (
            <div key={message.id} className={cn('flex', message.party === 'SELLER' && 'justify-end')}>
              <div className={cn('max-w-[80%] rounded-2xl px-3 py-2 text-sm', message.party === 'BUYER' ? 'bg-sky-100 text-sky-950' : 'bg-violet-100 text-violet-950')}>
                <p className="text-xs font-semibold opacity-70">
                  {message.party === 'BUYER' ? 'Người mua' : 'Người bán'} · {new Date(message.createdAt).toLocaleString('vi-VN')}
                </p>
                {message.attachmentUrl && message.attachmentType && <AttachmentView url={message.attachmentUrl} type={message.attachmentType} />}
                {message.content && <p className="whitespace-pre-line">{message.content}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export type { DisputeStatus }
