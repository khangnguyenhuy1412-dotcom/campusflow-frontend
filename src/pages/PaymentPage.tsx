import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Landmark, XCircle } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { EscrowCheckout } from '../components/EscrowCheckout'
import { paymentsApi } from '../api/endpoints'
import { Button, ErrorBox, Spinner } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { formatPrice } from '../lib/format'
import { PAYMENT_STATUS_LABELS } from '../lib/payments'

/**
 * /payments/:ref — the simulated bank page. With a real gateway the buyer would be on the bank's
 * site here; for the demo they choose whether the payment succeeds. No money moves.
 */
export function PaymentPage() {
  const ref = useParams().ref ?? ''
  const queryClient = useQueryClient()
  const payment = useQuery({ queryKey: ['payments', ref], queryFn: () => paymentsApi.get(ref), refetchInterval: q => q.state.data?.escrow && ['PENDING', 'PAID'].includes(q.state.data.status) ? 15000 : false })
  const result = useMutation({
    mutationFn: (success: boolean) => paymentsApi.mockResult(ref, success),
    onSuccess: (updated) => {
      queryClient.setQueryData(['payments', ref], updated)
      void queryClient.invalidateQueries({ queryKey: ['payment', updated.exchangeRequestId] })
    },
  })
  const secondsLeft = useCountdown(payment.data?.status === 'PENDING' ? payment.data.expiresAt : null)

  if (payment.isPending) return <Spinner />
  if (payment.isError) return <ErrorBox message={errorMessage(payment.error)} />
  const data = payment.data
  if (data.escrow) return <EscrowCheckout key={data.txnRef} payment={data} info={data.escrow} seconds={secondsLeft} />
  const pending = data.status === 'PENDING' && data.payer

  return (
    <div className="demo-receipt">
      <div>
        <div className="section-label flex items-center gap-2">
          <Landmark size={17} aria-hidden /> Giả lập · Không trừ tiền thật
        </div>
        <h1 className="mt-5">{PAYMENT_STATUS_LABELS[data.status]}</h1>
        {pending && <p className="mt-3 text-sm text-slate-600">Bạn cũng có thể trả tiền mặt khi gặp.</p>}
        <div className="mt-6 rounded-md bg-mist p-6">
          <p className="font-medium [overflow-wrap:anywhere]">{data.itemTitle}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-brand-700 tabular-nums">{formatPrice(data.amount)}</p>
        </div>
      </div>
      <div className="space-y-5">
        <dl className="receipt-lines text-sm">
          <Row label="Người nhận" value={data.payeeName} />
          <Row label="Mã giao dịch" value={<span className="font-mono">{data.txnRef}</span>} />
          {pending && secondsLeft !== null && (
            <Row label="Hết hạn sau" value={`${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`} />
          )}
        </dl>

        {result.isError && <ErrorBox message={errorMessage(result.error)} />}

        {pending ? (
          <div className="grid gap-2">
            <Button loading={result.isPending && result.variables === true} onClick={() => result.mutate(true)} disabled={secondsLeft === 0}>
              <CheckCircle2 size={16} /> Thanh toán giả lập · {formatPrice(data.amount)}
            </Button>
            <Button variant="secondary" loading={result.isPending && result.variables === false} onClick={() => result.mutate(false)}>
              <XCircle size={16} /> Giả lập thất bại
            </Button>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-slate-600" role="status">
            {data.status === 'PAID' && (data.payer
              ? 'Chỉ nhập mã bàn giao sau khi đã kiểm tra và nhận món đồ.'
              : 'Khoản thanh toán đang được giữ cho đến khi người mua xác nhận bàn giao.')}
            {data.status === 'SETTLED' && 'Đã hoàn tất chuyển tiền giả lập cho người bán.'}
            {data.status === 'REFUNDED' && 'Khoản thanh toán giả lập đã được hoàn lại cho người mua.'}
            {data.status === 'PENDING' && 'Đang chờ người mua xác nhận thanh toán.'}
            {data.status === 'FAILED' && 'Thanh toán không thành công, bạn chưa bị trừ tiền. Có thể thử lại từ trang giao dịch.'}
            {data.status === 'EXPIRED' && 'Phiên thanh toán đã hết hạn. Hãy bắt đầu lại từ trang giao dịch.'}
          </p>
        )}

        <Link to={`/exchanges/${data.exchangeRequestId}`} className="inline-flex min-h-11 items-center text-sm font-medium text-brand-700 hover:underline">
          ← Về trang giao dịch
        </Link>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-slate-800 [overflow-wrap:anywhere]">{value}</dd>
    </div>
  )
}

/** Seconds until {@code iso}, ticking every second; null when there is no deadline. */
function useCountdown(iso: string | null): number | null {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!iso) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [iso])
  return iso ? Math.max(0, Math.round((new Date(iso).getTime() - now) / 1000)) : null
}
