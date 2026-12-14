import { useQuery } from '@tanstack/react-query'
import { ChevronDown, Handshake, Mail, Phone, Truck } from 'lucide-react'
import { useState } from 'react'
import { staffSupportApi } from '../api/endpoints'
import type { StaffDeal } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { errorMessage } from '../lib/errors'
import { formatDateTime, formatPrice } from '../lib/format'
import { PAYMENT_STATUS_LABELS, PAYMENT_STATUS_TONES } from '../lib/payments'
import { DEAL_PROBLEM_LABELS } from '../lib/problems'
import { CaseDecisionForm } from './CaseDecisionForm'
import { AskStaffAssistantButton } from './StaffAssistantChat'
import { Badge, ErrorBox, Spinner } from './ui'

const DEAL_STATUS_LABELS: Record<StaffDeal['status'], string> = {
  PENDING: 'Chờ phản hồi',
  ACCEPTED: 'Đang diễn ra',
  REJECTED: 'Bị từ chối',
  CANCELLED: 'Đã hủy',
  COMPLETED: 'Hoàn tất',
}

/**
 * Next to a problem report, staff see the deal it is about: both sides and their records, the
 * shipping progress, every payment, and settle the case in one decision (money, sanctions, listing).
 */
export function StaffDealContext({ exchangeId }: { exchangeId: number }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(true)
  const deal = useQuery({ queryKey: ['staff-deal', exchangeId], queryFn: () => staffSupportApi.deal(exchangeId) })
  const data = deal.data
  const ownDeal = data && (data.buyerId === user?.id || data.sellerId === user?.id)
  return (
    <div className="border-b border-line bg-mist/60 text-sm">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-4 py-2 font-semibold">
        <span className="flex items-center gap-2">
          {data?.deliveryMethod === 'SHIPPING' ? <Truck size={16} /> : <Handshake size={16} />} Giao dịch #{exchangeId}
          {data && <Badge>{DEAL_STATUS_LABELS[data.status]}</Badge>}
        </span>
        <ChevronDown size={16} className={open ? 'rotate-180 transition' : 'transition'} />
      </button>
      {open && (
        <div className="max-h-[60dvh] space-y-3 overflow-y-auto px-4 pb-4">
          {deal.isPending ? (
            <Spinner />
          ) : deal.isError ? (
            <ErrorBox message={errorMessage(deal.error)} />
          ) : (
            data && (
              <>
                <p>
                  <b>{data.itemTitle}</b> · {formatPrice(data.amountDue ?? data.agreedPrice ?? data.itemPrice ?? 0)}
                  {data.deliveryMethod === 'SHIPPING' && <span className="text-slate-500"> · giao qua ship (người nhận trả phí ship)</span>}
                </p>
                {!ownDeal && <AskStaffAssistantButton context={{ exchangeId }} label={`giao dịch #${exchangeId}`} />}
                <div className="grid gap-2 sm:grid-cols-2">
                  {(
                    [
                      ['Người mua', data.buyer],
                      ['Người bán', data.seller],
                    ] as const
                  ).map(([role, person]) => (
                    <div key={role} className="rounded-xl bg-surface p-2">
                      <p className="text-xs text-slate-500">{role}</p>
                      <p className="font-medium">{person.fullName}</p>
                      <p className="flex items-center gap-1 text-xs text-slate-600">
                        <Mail size={12} /> {person.email}
                      </p>
                      {person.phoneNumber && (
                        <p className="flex items-center gap-1 text-xs text-slate-600">
                          <Phone size={12} /> {person.phoneNumber}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                <ul className="space-y-0.5 text-xs text-slate-600">
                  <li>Tạo: {formatDateTime(data.createdAt)}</li>
                  {data.acceptedAt && <li>Chốt: {formatDateTime(data.acceptedAt)}</li>}
                  {data.payBy && !data.paidAt && <li>Hạn thanh toán: {formatDateTime(data.payBy)}</li>}
                  {data.paidAt && <li>Thanh toán: {formatDateTime(data.paidAt)}</li>}
                  {data.shippingAddress && <li>Địa chỉ nhận: {data.shippingAddress}</li>}
                  {data.shippedAt && (
                    <li>
                      Gửi hàng: {formatDateTime(data.shippedAt)} · {data.shippingCarrier} <b className="font-mono">{data.trackingCode}</b>
                    </li>
                  )}
                  {data.deliveredAt && !data.shippedAt && <li>Người bán báo đã giao: {formatDateTime(data.deliveredAt)}</li>}
                  {data.receiverObjected && <li className="text-amber-700">Người mua đã báo vấn đề: giao dịch không tự hoàn tất.</li>}
                  {data.completedAt && <li>Hoàn tất: {formatDateTime(data.completedAt)}</li>}
                </ul>
                {data.payments.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase text-slate-500">Thanh toán</p>
                    {data.payments.map((payment) => (
                      <div key={payment.txnRef} className="flex flex-wrap items-center gap-2 rounded-lg bg-surface px-2 py-1 text-xs">
                        <Badge tone={PAYMENT_STATUS_TONES[payment.status]}>{PAYMENT_STATUS_LABELS[payment.status]}</Badge>
                        <span className="font-mono">{payment.txnRef}</span>
                        <span>{formatPrice(payment.paidAmount ?? payment.amount)}</span>
                        {payment.gatewayReference && <span className="text-slate-500">NH: {payment.gatewayReference}</span>}
                        {payment.note && <span className="text-amber-700">{payment.note}</span>}
                        {payment.refundAmount !== null && <span className="text-amber-700">Chia: hoàn {formatPrice(payment.refundAmount)} cho người mua</span>}
                        {payment.refundReference && <span className="text-emerald-700">Đã hoàn: {payment.refundReference}</span>}
                        {payment.payoutReference && <span className="text-emerald-700">Đã chuyển người bán: {payment.payoutReference}</span>}
                      </div>
                    ))}
                  </div>
                )}
                {data.tickets.length > 1 && (
                  <p className="text-xs text-slate-500">
                    {data.tickets.length} cuộc trao đổi về giao dịch này:{' '}
                    {data.tickets.map((ticket) => `#${ticket.id} ${ticket.user.fullName}${ticket.category ? ` (${DEAL_PROBLEM_LABELS[ticket.category]})` : ''}`).join(', ')}
                  </p>
                )}
                {data.status === 'PENDING' || data.status === 'REJECTED' ? null : ownDeal ? (
                  <p className="text-xs text-slate-500">Bạn tham gia giao dịch này nên không thể tự quyết định; nhờ thành viên khác.</p>
                ) : (
                  <CaseDecisionForm deal={data} />
                )}
              </>
            )
          )}
        </div>
      )}
    </div>
  )
}
