import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, CreditCard, Landmark, XCircle } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { paymentsApi } from '../api/endpoints'
import { Badge, Button, Card, ErrorBox, Spinner } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { formatPrice } from '../lib/format'
import { PAYMENT_STATUS_LABELS, PAYMENT_STATUS_TONES } from '../lib/payments'

/**
 * /payments/:ref — the simulated bank page. With a real gateway the buyer would be on the bank's
 * site here; for the demo they choose whether the payment succeeds. No money moves.
 */
export function PaymentPage() {
  const ref = useParams().ref ?? ''
  const queryClient = useQueryClient()
  const payment = useQuery({ queryKey: ['payments', ref], queryFn: () => paymentsApi.get(ref) })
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
  const pending = data.status === 'PENDING' && data.payer

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        <Landmark size={18} className="shrink-0" /> Cổng thanh toán giả lập dùng cho bản demo, không trừ tiền thật.
      </div>
      <Card className="space-y-5 p-6">
        <div className="text-center">
          <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient text-white">
            <CreditCard size={26} />
          </span>
          <p className="text-sm text-slate-500">Thanh toán cho</p>
          <p className="font-semibold">{data.itemTitle}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-brand-700 tabular-nums">{formatPrice(data.amount)}</p>
          <div className="mt-2">
            <Badge tone={PAYMENT_STATUS_TONES[data.status]}>{PAYMENT_STATUS_LABELS[data.status]}</Badge>
          </div>
        </div>

        <dl className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
          <Row label="Người nhận" value={data.payeeName} />
          <Row label="Mã giao dịch" value={<span className="font-mono">{data.txnRef}</span>} />
          {pending && secondsLeft !== null && (
            <Row label="Hết hạn sau" value={`${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`} />
          )}
        </dl>

        {result.isError && <ErrorBox message={errorMessage(result.error)} />}

        {pending ? (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" loading={result.isPending && result.variables === false} onClick={() => result.mutate(false)}>
              <XCircle size={16} /> Giả lập thất bại
            </Button>
            <Button loading={result.isPending && result.variables === true} onClick={() => result.mutate(true)} disabled={secondsLeft === 0}>
              <CheckCircle2 size={16} /> Thanh toán
            </Button>
          </div>
        ) : (
          <p className="text-center text-sm text-slate-600">
            {data.status === 'PAID' && 'Thanh toán thành công! Tiền được giữ an toàn cho đến khi bạn nhận đồ và nhập mã bàn giao.'}
            {data.status === 'FAILED' && 'Thanh toán không thành công, bạn chưa bị trừ tiền. Có thể thử lại từ trang giao dịch.'}
            {data.status === 'EXPIRED' && 'Phiên thanh toán đã hết hạn. Hãy bắt đầu lại từ trang giao dịch.'}
          </p>
        )}

        <Link to={`/exchanges/${data.exchangeRequestId}`} className="block text-center text-sm font-medium text-brand-600 hover:text-brand-800">
          ← Về trang giao dịch
        </Link>
      </Card>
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
