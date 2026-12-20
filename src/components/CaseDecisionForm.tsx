import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Gavel, History, NotebookPen, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { staffSupportApi } from '../api/endpoints'
import type { CaseOutcome, CaseSanction, StaffDeal, Strike, StrikeKind } from '../api/types'
import { errorMessage } from '../lib/errors'
import { formatDateTime, formatPrice } from '../lib/format'
import { DEAL_PROBLEM_LABELS } from '../lib/problems'
import { cn } from '../lib/cn'
import { DealEvidenceCompare } from './DealEvidenceCompare'
import { TrustFacts } from './TrustCard'
import { Badge, Button, Field, Select, TextArea } from './ui'

const OUTCOMES: { value: CaseOutcome; label: string; hint: string }[] = [
  { value: 'REFUND_BUYER', label: 'Người mua đúng', hint: 'Hủy giao dịch (nếu đang mở), hoàn toàn bộ tiền' },
  { value: 'RELEASE_TO_SELLER', label: 'Người bán đúng', hint: 'Hoàn tất giao dịch, chuyển tiền cho người bán' },
  { value: 'SPLIT', label: 'Chia tiền', hint: 'Hoàn một phần cho người mua, phần còn lại cho người bán' },
]

const SANCTIONS: { value: CaseSanction; label: string }[] = [
  { value: 'NONE', label: 'Không xử lý' },
  { value: 'WARNING', label: 'Cảnh cáo (không tính gậy)' },
  { value: 'STRIKE', label: 'Ghi 1 lần bùng hàng' },
  { value: 'BLOCK_7_DAYS', label: 'Khóa giao dịch 7 ngày' },
  { value: 'BAN', label: 'Khóa tài khoản' },
]

/** Ready-made reasons; staff pick one and adjust the details. */
const REASON_TEMPLATES: { label: string; outcome: CaseOutcome; text: string; seller?: CaseSanction; buyer?: CaseSanction }[] = [
  {
    label: 'Hàng không đúng mô tả',
    outcome: 'REFUND_BUYER',
    seller: 'WARNING',
    text: 'Bằng chứng cho thấy món đồ không đúng mô tả trong tin đăng. Người mua được hoàn tiền.',
  },
  {
    label: 'Người bán bỏ giao dịch',
    outcome: 'REFUND_BUYER',
    seller: 'STRIKE',
    text: 'Người bán đã chốt nhưng không giao/không phản hồi. Người mua được hoàn tiền, người bán bị ghi một lần bùng hàng.',
  },
  {
    label: 'Người mua đã nhận đủ',
    outcome: 'RELEASE_TO_SELLER',
    text: 'Bằng chứng cho thấy người mua đã nhận đúng món đồ như mô tả. Tiền được chuyển cho người bán.',
  },
  {
    label: 'Khiếu nại sai sự thật',
    outcome: 'RELEASE_TO_SELLER',
    buyer: 'STRIKE',
    text: 'Khiếu nại không đúng sự thật theo bằng chứng của hai bên. Tiền được chuyển cho người bán, người mua bị ghi một lần vi phạm.',
  },
  {
    label: 'Lỗi nhỏ, chia tiền',
    outcome: 'SPLIT',
    text: 'Món đồ có lỗi nhỏ không được ghi trong mô tả nhưng vẫn dùng được. Người mua được hoàn một phần, phần còn lại chuyển cho người bán.',
  },
  {
    label: 'Hư hỏng khi vận chuyển',
    outcome: 'SPLIT',
    text: 'Hàng hư hỏng trong lúc vận chuyển, không do lỗi rõ ràng của bên nào. Hai bên chia thiệt hại.',
  },
]

const EVIDENCE_REQUEST =
  'Để ban quản trị xử lý chính xác, bạn vui lòng gửi thêm bằng chứng (ảnh món đồ, ảnh chụp tin nhắn, video mở hàng, mã vận đơn...) ngay trong cuộc trò chuyện này trong 48 giờ. Quá hạn, chúng tôi sẽ quyết định dựa trên thông tin hiện có.'

const STRIKE_LABELS: Record<StrikeKind, string> = {
  BUYER_CANCELLED_AFTER_ACCEPT: 'Người mua hủy sau khi chốt',
  SELLER_CANCELLED_AFTER_ACCEPT: 'Người bán hủy sau khi chốt',
  PAYMENT_OVERDUE: 'Không thanh toán đúng hạn',
  SHIP_OVERDUE: 'Không gửi hàng đúng hạn',
  STAFF_CONFIRMED: 'Ban quản trị xác nhận vi phạm',
  WARNING: 'Cảnh cáo',
}

/** What arrived for the deal and is still held (the base for a split). */
function heldAmount(deal: StaffDeal): number | null {
  const held = deal.payments.find((payment) => ['PAID', 'RELEASE_PENDING', 'REFUND_PENDING'].includes(payment.status))
  return held ? (held.paidAmount ?? held.amount) : null
}

/**
 * One form that settles a reported deal: who gets the money (all, nothing or a split), what happens to
 * each side, whether the listing goes, and closing the conversations with the conclusion. Staff can
 * also ask a side for more evidence and look at both sides' records first.
 */
export function CaseDecisionForm({ deal, onDone }: { deal: StaffDeal; onDone?: () => void }) {
  const queryClient = useQueryClient()
  const [outcome, setOutcome] = useState<CaseOutcome>('REFUND_BUYER')
  const [refund, setRefund] = useState('')
  const [reason, setReason] = useState('')
  const [buyerSanction, setBuyerSanction] = useState<CaseSanction>('NONE')
  const [sellerSanction, setSellerSanction] = useState<CaseSanction>('NONE')
  const [removeItem, setRemoveItem] = useState(false)
  const [closeTickets, setCloseTickets] = useState(true)
  const [warnings, setWarnings] = useState<string[]>([])

  const held = heldAmount(deal)
  const refundValue = refund === '' ? null : Number(refund)
  const cancelledOnly = deal.status === 'CANCELLED'
  const splitInvalid =
    outcome === 'SPLIT' && (held === null || refundValue === null || !Number.isInteger(refundValue) || refundValue < 1000 || refundValue >= held)

  const decide = useMutation({
    mutationFn: () =>
      staffSupportApi.decideCase(deal.id, {
        outcome,
        refundAmount: outcome === 'SPLIT' ? refundValue : null,
        reason: reason.trim(),
        buyerSanction,
        sellerSanction,
        removeItem,
        closeTickets,
      }),
    onSuccess: (result) => {
      setWarnings(result.warnings)
      queryClient.setQueryData(['staff-deal', deal.id], result.deal)
      void queryClient.invalidateQueries({ queryKey: ['moderation'] })
      void queryClient.invalidateQueries({ queryKey: ['staff-trust'] })
      void queryClient.invalidateQueries({ queryKey: ['support'] })
      toast.success('Đã ra quyết định. Hai bên đã được thông báo; khoản tiền (nếu có) vào Hàng chờ tiền.')
      if (result.warnings.length === 0) onDone?.()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const applyTemplate = (template: (typeof REASON_TEMPLATES)[number]) => {
    if (cancelledOnly && template.outcome !== 'REFUND_BUYER') return
    setOutcome(template.outcome)
    setReason(template.text)
    setBuyerSanction(template.buyer ?? 'NONE')
    setSellerSanction(template.seller ?? 'NONE')
  }

  const summary = [
    outcome === 'REFUND_BUYER'
      ? 'hoàn toàn bộ tiền cho người mua'
      : outcome === 'RELEASE_TO_SELLER'
        ? 'chuyển tiền cho người bán'
        : `hoàn ${refundValue ? formatPrice(refundValue) : '?'} cho người mua, phần còn lại cho người bán`,
    buyerSanction !== 'NONE' && `người mua: ${SANCTIONS.find((s) => s.value === buyerSanction)?.label.toLowerCase()}`,
    sellerSanction !== 'NONE' && `người bán: ${SANCTIONS.find((s) => s.value === sellerSanction)?.label.toLowerCase()}`,
    removeItem && 'gỡ tin đăng',
  ]
    .filter(Boolean)
    .join('; ')

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <PartyRecord userId={deal.buyerId} role="Người mua" name={deal.buyer.fullName} />
        <PartyRecord userId={deal.sellerId} role="Người bán" name={deal.seller.fullName} />
      </div>

      <DealEvidenceCompare deal={deal} />

      <EvidenceRequests deal={deal} />

      <section className="space-y-3 rounded-xl border border-line bg-surface p-3">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Gavel size={16} className="text-brand-600" /> Kết luận vụ việc
        </p>

        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-500">Mẫu lý do</p>
          <div className="flex flex-wrap gap-1.5">
            {REASON_TEMPLATES.map((template) => (
              <button
                key={template.label}
                type="button"
                disabled={cancelledOnly && template.outcome !== 'REFUND_BUYER'}
                onClick={() => applyTemplate(template)}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-40"
              >
                {template.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Kết quả">
          {OUTCOMES.map((option) => {
            const disabled = (cancelledOnly && option.value !== 'REFUND_BUYER') || (option.value === 'SPLIT' && held === null)
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={outcome === option.value}
                disabled={disabled}
                onClick={() => setOutcome(option.value)}
                className={cn(
                  'rounded-xl border-2 p-2.5 text-left text-sm transition disabled:opacity-40',
                  outcome === option.value ? 'border-brand-500 bg-brand-50/60' : 'border-line hover:border-slate-300',
                )}
              >
                <span className="block font-semibold">{option.label}</span>
                <span className="block text-xs text-slate-500">{option.hint}</span>
              </button>
            )
          })}
        </div>
        {cancelledOnly && <p className="text-xs text-slate-500">Giao dịch đã hủy: chỉ có thể hoàn tiền cho người mua.</p>}

        {outcome === 'SPLIT' && held !== null && (
          <Field
            label={`Hoàn cho người mua (đ) · đã nhận ${formatPrice(held)}`}
            type="number"
            inputMode="numeric"
            min={1000}
            step={1000}
            value={refund}
            onChange={(event) => setRefund(event.target.value)}
            error={refund !== '' && splitInvalid ? `Từ 1.000 đ đến dưới ${formatPrice(held)}` : undefined}
            hint={refundValue && !splitInvalid ? `Người bán nhận ${formatPrice(held - refundValue)}` : undefined}
          />
        )}

        <TextArea
          label="Lý do (gửi cho cả hai bên, lưu nhật ký)"
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />

        <div className="grid gap-2 sm:grid-cols-2">
          <Select label="Xử lý người mua" value={buyerSanction} onChange={(event) => setBuyerSanction(event.target.value as CaseSanction)}>
            {SANCTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select label="Xử lý người bán" value={sellerSanction} onChange={(event) => setSellerSanction(event.target.value as CaseSanction)}>
            {SANCTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={removeItem} onChange={(event) => setRemoveItem(event.target.checked)} />
            Gỡ tin đăng (hàng giả, cấm, sai mô tả...)
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={closeTickets} onChange={(event) => setCloseTickets(event.target.checked)} />
            Gửi kết luận và đóng các cuộc trao đổi
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <p className="min-w-0 flex-1 basis-60 text-xs text-slate-500">Sẽ thực hiện: {summary}.</p>
          <Button
            loading={decide.isPending}
            disabled={!reason.trim() || splitInvalid}
            onClick={() => window.confirm(`Xác nhận quyết định: ${summary}?`) && decide.mutate()}
          >
            <Gavel size={16} /> Ra quyết định
          </Button>
        </div>
        {warnings.length > 0 && (
          <div className="space-y-1 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            <p className="flex items-center gap-2 font-semibold">
              <AlertTriangle size={16} /> Cần xử lý thêm bằng tay
            </p>
            <ul className="list-disc pl-5">
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  )
}

/** One side's record (strikes, completed deals) with the option to pardon a strike. */
export function PartyRecord({ userId, role, name }: { userId: number; role: string; name: string }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const trust = useQuery({ queryKey: ['staff-trust', userId], queryFn: () => staffSupportApi.userTrust(userId) })
  const strikes = useQuery({ queryKey: ['staff-trust', userId, 'strikes'], queryFn: () => staffSupportApi.strikes(userId), enabled: open })
  const pardon = useMutation({
    mutationFn: (strike: Strike) => staffSupportApi.pardon(strike.id),
    onSuccess: () => {
      toast.success('Đã xóa vi phạm')
      void queryClient.invalidateQueries({ queryKey: ['staff-trust', userId] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  return (
    <div className="space-y-2 rounded-xl bg-surface p-2.5 text-sm">
      <p className="text-xs text-slate-500">
        {role} · <b className="text-ink">{name}</b>
      </p>
      {trust.data && <TrustFacts trust={trust.data} />}
      <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
        <History size={12} /> {open ? 'Ẩn lịch sử vi phạm' : 'Xem lịch sử vi phạm'}
      </button>
      {open &&
        (strikes.data?.length === 0 ? (
          <p className="text-xs text-slate-500">Chưa có vi phạm nào.</p>
        ) : (
          <ul className="space-y-1">
            {strikes.data?.map((strike) => (
              <li key={strike.id} className={cn('flex flex-wrap items-center gap-2 rounded-lg bg-mist px-2 py-1 text-xs', strike.pardonedAt && 'opacity-50')}>
                <Badge tone={strike.counts ? 'rose' : 'amber'}>{STRIKE_LABELS[strike.kind]}</Badge>
                <span>{formatDateTime(strike.createdAt)}</span>
                {strike.exchangeRequestId && <span>GD #{strike.exchangeRequestId}</span>}
                {strike.note && <span className="text-slate-600">{strike.note}</span>}
                {strike.pardonedAt ? (
                  <span className="text-emerald-700">Đã xóa</span>
                ) : (
                  <button
                    type="button"
                    className="ml-auto flex items-center gap-1 text-brand-700 hover:underline"
                    onClick={() => window.confirm('Xóa vi phạm này (bỏ qua cho người dùng)?') && pardon.mutate(strike)}
                  >
                    <Undo2 size={12} /> Xóa
                  </button>
                )}
              </li>
            ))}
          </ul>
        ))}
      <StaffNotes userId={userId} />
    </div>
  )
}

/** Internal notes staff keep about a user (e.g. many returns); the user never sees them. */
function StaffNotes({ userId }: { userId: number }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const notes = useQuery({ queryKey: ['staff-notes', userId], queryFn: () => staffSupportApi.notes(userId), enabled: open })
  const add = useMutation({
    mutationFn: () => staffSupportApi.addNote(userId, draft.trim()),
    onSuccess: () => {
      setDraft('')
      toast.success('Đã lưu ghi chú')
      void queryClient.invalidateQueries({ queryKey: ['staff-notes', userId] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  return (
    <div className="space-y-1.5">
      <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
        <NotebookPen size={12} /> {open ? 'Ẩn ghi chú nội bộ' : 'Ghi chú nội bộ'}
      </button>
      {open && (
        <>
          {notes.data?.length === 0 && <p className="text-xs text-slate-500">Chưa có ghi chú. Người dùng không thấy các ghi chú này.</p>}
          <ul className="space-y-1">
            {notes.data?.map((note) => (
              <li key={note.id} className="rounded-lg bg-mist px-2 py-1 text-xs">
                <p className="whitespace-pre-line text-ink">{note.content}</p>
                <p className="mt-0.5 text-slate-500">
                  {note.authorName} · {formatDateTime(note.createdAt)}
                </p>
              </li>
            ))}
          </ul>
          <TextArea
            rows={2}
            maxLength={1000}
            value={draft}
            placeholder="VD: trả hàng 4 lần trong tháng, đều lý do đổi ý — theo dõi thêm"
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button size="sm" variant="soft" disabled={draft.trim().length < 3} loading={add.isPending} onClick={() => add.mutate()}>
            Lưu ghi chú
          </Button>
        </>
      )}
    </div>
  )
}

/** Ask a side for more evidence with a 48h deadline, in their own conversation about the deal. */
function EvidenceRequests({ deal }: { deal: StaffDeal }) {
  const openTickets = deal.tickets.filter((ticket) => ticket.status === 'OPEN')
  const ask = useMutation({
    mutationFn: (ticketId: number) => staffSupportApi.send(ticketId, EVIDENCE_REQUEST),
    onSuccess: () => toast.success('Đã gửi yêu cầu bổ sung bằng chứng (hạn 48 giờ)'),
    onError: (error) => toast.error(errorMessage(error)),
  })
  if (openTickets.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-slate-500">Yêu cầu bổ sung bằng chứng:</span>
      {openTickets.map((ticket) => (
        <Button
          key={ticket.id}
          size="sm"
          variant="soft"
          loading={ask.isPending && ask.variables === ticket.id}
          onClick={() => ask.mutate(ticket.id)}
        >
          {ticket.user.id === deal.buyerId ? 'Người mua' : ticket.user.id === deal.sellerId ? 'Người bán' : ticket.user.fullName}
          {ticket.category && ` · ${DEAL_PROBLEM_LABELS[ticket.category]}`}
        </Button>
      ))}
    </div>
  )
}
