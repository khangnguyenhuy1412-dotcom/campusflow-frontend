import { useMutation, useQuery } from '@tanstack/react-query'
import { CreditCard, Info, Lock, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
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
  const payment = useQuery({
    queryKey: ['payment', request.id],
    queryFn: async () => (await paymentsApi.latest(request.id)) ?? null,
  })
  const start = useMutation({
    mutationFn: () => paymentsApi.start(request.id),
    onSuccess: (started) => started.checkoutUrl && navigate(started.checkoutUrl),
    onError: (error) => toast.error(errorMessage(error)),
  })

  const latest = payment.data
  const canPay = isBuyer && request.status === 'ACCEPTED' && (!latest || ['FAILED', 'EXPIRED', 'PENDING'].includes(latest.status))
  if (payment.isPending || (!latest && !canPay)) return null

  return (
    <Card className="payment-panel space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <CreditCard size={20} />
        </span>
        {/* basis-52: on phones the status badge wraps below instead of squeezing the text */}
        <div className="min-w-0 flex-1 basis-52">
          <p className="display-title text-2xl">Thanh toán trực tuyến</p>
          <p className="text-sm text-slate-500">
            {formatPrice(latest?.amount ?? request.agreedPrice ?? request.item.price)} · tiền được giữ đến khi hai bạn xác nhận bàn giao
          </p>
        </div>
        {latest && <Badge tone={PAYMENT_STATUS_TONES[latest.status]}>{PAYMENT_STATUS_LABELS[latest.status]}</Badge>}
      </div>

      {latest?.status === 'PAID' && (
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
            <Info size={14} className="mt-0.5 shrink-0" /> Không bắt buộc: bạn vẫn có thể trả tiền mặt khi gặp. Đây là cổng thanh toán giả lập, không trừ tiền thật.
          </p>
          <Button loading={start.isPending} onClick={() => start.mutate()}>
            <CreditCard size={16} /> {latest?.status === 'PENDING' ? 'Tiếp tục thanh toán' : 'Thanh toán ngay'}
          </Button>
        </div>
      )}
    </Card>
  )
}
