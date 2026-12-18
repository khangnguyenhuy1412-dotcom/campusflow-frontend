import { useExchangePayment } from '../hooks/useExchangePayment'
import { useMutation } from '@tanstack/react-query'
import { CreditCard, Info, Lock, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { escrowLabels } from '../api/escrow'
import { paymentsApi } from '../api/endpoints'
import type { ExchangeRequest } from '../api/types'
import { errorMessage } from '../lib/errors'
import { formatPrice } from '../lib/format'
import { PAYMENT_STATUS_LABELS, PAYMENT_STATUS_TONES } from '../lib/payments'
import { Badge, Button, Card } from './ui'

/**
 * Optional online payment for an accepted SALE deal. The money is held until the QR hand-over and
 * refunded if the deal is cancelled; paying in cash at the meetup still works.
 */
export function PaymentPanel({ request, isBuyer }: { request: ExchangeRequest; isBuyer: boolean }) {
  const navigate = useNavigate()
  const [cash, selectCash] = useState(false)
  const payment = useExchangePayment(request)
  const start = useMutation({
    mutationFn: () => paymentsApi.start(request.id),
    onSuccess: started => {
      void payment.refetch()
      navigate(started.checkoutUrl ?? '/payments/' + started.txnRef)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const latest = payment.data
  const info = latest?.escrow
  const expired = info?.state === 'CREATED' && !!latest && Date.parse(latest.expiresAt) <= payment.dataUpdatedAt
  const canPay = info?.state !== 'REPORTED' && isBuyer && request.status === 'ACCEPTED' && (!latest || ['FAILED', 'EXPIRED', 'PENDING'].includes(latest.status))
  if (payment.isPending || (!latest && !canPay)) return null

  return (
    <Card className="payment-panel space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <CreditCard size={20} />
        </span>
        {/* basis-52: on phones the status badge wraps below instead of squeezing the text */}
        <div className="min-w-0 flex-1 basis-52">
          <p className="display-title text-2xl">Phương thức thanh toán</p>
          <p className="text-sm text-slate-500">
            {formatPrice(latest?.amount ?? request.agreedPrice ?? request.item.price)} · {info ? 'Trung gian mô phỏng' : latest?.status === 'PAID' ? 'Giả lập' : 'Có thể trả trực tiếp khi gặp'}
          </p>
        </div>
        {latest && <Badge tone={PAYMENT_STATUS_TONES[latest.status]}>{info ? escrowLabels[expired || latest.status === 'EXPIRED' ? 'EXPIRED' : info.state] : PAYMENT_STATUS_LABELS[latest.status]}</Badge>}
      </div>

      {info && latest && <div className="space-y-2 text-sm">
        {info.state === 'REPORTED' && <p>Đang chờ admin kiểm tra tiền vào. Chưa nên bàn giao.</p>}
        {info.state === 'HELD' && <p>Admin đã xác nhận tiền vào. Người mua nhập mã lúc nhận hàng để bắt đầu 72 giờ chờ giải ngân.</p>}
        {info.state === 'DELIVERED' && <p>Người bán đã báo giao. Tiền vẫn được giữ đến khi người mua kiểm tra hàng và xác nhận mã.</p>}
        {info.state === 'WAITING' && info.releaseAt && <p>Dự kiến giải ngân từ <b>{new Date(info.releaseAt).toLocaleString('vi-VN')}</b> nếu không có khiếu nại.</p>}
        {info.state === 'CANCEL_REVIEW' && <p>Admin sẽ đối soát và hoàn ví nếu đã nhận tiền.</p>}
        {info.state === 'REVIEW' && <p>Chờ kiểm tra bàn giao. Tiền vẫn bị giữ. Liên hệ hỗ trợ nếu cần xử lý.</p>}
        {info.state === 'FROZEN' && <p>Tiền đã bị khóa do khiếu nại. Không tự động giải ngân.</p>}
        {info.state === 'DECLINED' && <p>Chưa xác nhận được khoản thu. {info.note}</p>}
        <Link className="underline" to={'/payments/' + latest.txnRef}>Chi tiết · {latest.txnRef}</Link>
      </div>}
      {!info && latest?.status === 'PAID' && (
        <p className="flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-800">
          <Lock size={16} className="mt-0.5 shrink-0" />
          {isBuyer
            ? 'Bạn đã thanh toán. CampusFlow giữ tiền và chỉ chuyển cho người bán sau khi bạn nhập mã bàn giao. Nếu giao dịch bị hủy, tiền được hoàn lại.'
            : 'Người mua đã thanh toán. Tiền sẽ được chuyển cho bạn ngay khi người mua nhập mã bàn giao tại buổi gặp.'}
        </p>
      )}
      {latest?.status === 'SETTLED' && (
        <p className="flex items-center gap-2 text-sm text-emerald-700">
          <ShieldCheck size={16} /> {isBuyer ? 'Tiền đã được chuyển cho người bán.' : 'Tiền đã được chuyển cho bạn.'}
        </p>
      )}
      {latest?.status === 'REFUNDED' && <p className="text-sm text-slate-600">Giao dịch đã hủy nên tiền đã được hoàn lại cho người mua.</p>}

      {canPay && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <p className="flex items-start gap-1.5 text-xs text-slate-500">
            <Info size={14} className="mt-0.5 shrink-0" /> Trả trực tiếp khi gặp bằng cách bỏ qua bước chuyển khoản. Hoặc chọn trung gian mô phỏng, miễn phí và giữ tiền 72 giờ sau xác nhận mã.
          </p>
          {latest?.status !== 'PENDING' && <Button variant="secondary" onClick={() => selectCash(!cash)}>
            {cash ? 'Đổi phương thức' : 'Trả trực tiếp khi gặp'}
          </Button>}
          {cash && latest?.status !== 'PENDING' ? <p className="text-sm">Trả trực tiếp cho người bán khi nhận hàng. Giao dịch không đi qua ví.</p>
            : <Button loading={start.isPending} onClick={() => start.mutate()}>
            <CreditCard size={16} /> {latest?.status === 'PENDING' && !expired ? 'Tiếp tục thanh toán' : 'Chọn thanh toán trung gian'}
          </Button>}
        </div>
      )}
    </Card>
  )
}
