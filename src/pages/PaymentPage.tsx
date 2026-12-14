import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Clock, CreditCard, ExternalLink, Landmark, RefreshCw, XCircle } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { paymentsApi } from '../api/endpoints'
import type { Payment } from '../api/types'
import { Badge, Button, Card, ErrorBox, Spinner } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { formatPrice } from '../lib/format'
import { PAYMENT_STATUS_LABELS, PAYMENT_STATUS_TONES } from '../lib/payments'

/** While waiting for payOS, ask again this often (the webhook usually arrives within seconds). */
const CHECK_EVERY_MS = 5000

/**
 * /payments/:ref. For payOS this is where the buyer lands after paying (or closing) the VietQR page:
 * it keeps asking the backend, which asks payOS, until the transfer is confirmed. For the simulator
 * it is the fake bank page where the buyer chooses whether the payment succeeds (no money moves).
 */
export function PaymentPage() {
  const ref = useParams().ref ?? ''
  const [params] = useSearchParams()
  const queryClient = useQueryClient()
  const payment = useQuery({ queryKey: ['payments', ref], queryFn: () => paymentsApi.get(ref) })
  const data = payment.data
  const waitingForPayos = data?.provider === 'PAYOS' && data.status === 'PENDING' && data.payer

  // payOS: check right away and then every few seconds while the transfer is pending
  const check = useQuery({
    queryKey: ['payments', ref, 'check'],
    queryFn: () => paymentsApi.check(ref),
    enabled: Boolean(waitingForPayos),
    refetchInterval: CHECK_EVERY_MS,
    refetchOnWindowFocus: true,
  })
  useEffect(() => {
    if (!check.data) return
    queryClient.setQueryData(['payments', ref], check.data)
    void queryClient.invalidateQueries({ queryKey: ['payment', check.data.exchangeRequestId] })
  }, [check.data, queryClient, ref])

  const result = useMutation({
    mutationFn: (success: boolean) => paymentsApi.mockResult(ref, success),
    onSuccess: (updated) => {
      queryClient.setQueryData(['payments', ref], updated)
      void queryClient.invalidateQueries({ queryKey: ['payment', updated.exchangeRequestId] })
    },
  })
  const secondsLeft = useCountdown(data?.status === 'PENDING' ? data.expiresAt : null)

  if (payment.isPending) return <Spinner />
  if (payment.isError || !data) return <ErrorBox message={errorMessage(payment.error)} />
  const simulated = data.provider === 'MOCK'
  const pending = data.status === 'PENDING' && data.payer
  // payOS appends ?cancel=true when the buyer closes its page without paying
  const closedPayos = !simulated && params.get('cancel') === 'true'

  return (
    <div className="mx-auto max-w-md space-y-4">
      {simulated && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Landmark size={18} className="shrink-0" /> Cổng thanh toán giả lập dùng cho bản demo, không trừ tiền thật.
        </div>
      )}
      <Card className="space-y-5 p-6">
        <div className="text-center">
          <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-brand">
            <CreditCard size={26} />
          </span>
          <p className="text-sm text-slate-500">Thanh toán cho</p>
          <p className="font-semibold">{data.itemTitle}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-brand-600">{formatPrice(data.amount)}</p>
          <div className="mt-2">
            <Badge tone={PAYMENT_STATUS_TONES[data.status]}>{PAYMENT_STATUS_LABELS[data.status]}</Badge>
          </div>
        </div>

        <dl className="space-y-2 rounded-xl bg-mist p-4 text-sm">
          <Row label="Người nhận" value={data.payeeName} />
          <Row label="Mã giao dịch" value={<span className="font-mono">{data.txnRef}</span>} />
          {data.paidAmount !== null && data.paidAmount !== data.amount && <Row label="Số tiền đã nhận" value={formatPrice(data.paidAmount)} />}
          {pending && secondsLeft !== null && (
            <Row label="Hết hạn sau" value={`${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`} />
          )}
        </dl>

        {result.isError && <ErrorBox message={errorMessage(result.error)} />}

        {pending && simulated && (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" loading={result.isPending && result.variables === false} onClick={() => result.mutate(false)}>
              <XCircle size={16} /> Giả lập thất bại
            </Button>
            <Button loading={result.isPending && result.variables === true} onClick={() => result.mutate(true)} disabled={secondsLeft === 0}>
              <CheckCircle2 size={16} /> Thanh toán
            </Button>
          </div>
        )}

        {pending && !simulated && (
          <PayosWaiting
            payment={data}
            closed={closedPayos}
            checking={check.isFetching}
            expired={secondsLeft === 0}
            onCheck={() => void check.refetch()}
          />
        )}

        {!pending && <Outcome payment={data} />}

        <Link to={`/exchanges/${data.exchangeRequestId}`} className="block text-center text-sm font-medium text-brand-600 hover:text-brand-800">
          ← Về trang giao dịch
        </Link>
      </Card>
    </div>
  )
}

/** Back from payOS but the transfer is not confirmed yet: keep checking, or reopen the QR page. */
function PayosWaiting({
  payment,
  closed,
  checking,
  expired,
  onCheck,
}: {
  payment: Payment
  closed: boolean
  checking: boolean
  expired: boolean
  onCheck: () => void
}) {
  if (expired) {
    return <p className="text-center text-sm text-slate-600">Phiên thanh toán đã hết hạn. Hãy bắt đầu lại từ trang giao dịch.</p>
  }
  return (
    <div className="space-y-3">
      <p className="flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-800" role="status">
        <Clock size={16} className="mt-0.5 shrink-0" />
        {closed
          ? 'Bạn đã đóng trang thanh toán. Nếu đã chuyển khoản, hệ thống sẽ tự cập nhật trong giây lát; nếu chưa, mở lại trang thanh toán để quét mã QR.'
          : 'Đang chờ ngân hàng xác nhận chuyển khoản. Trang sẽ tự cập nhật, bạn không cần tải lại.'}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" loading={checking} onClick={onCheck}>
          <RefreshCw size={16} /> Kiểm tra lại
        </Button>
        {payment.checkoutUrl && (
          <Button onClick={() => window.location.assign(payment.checkoutUrl as string)}>
            <ExternalLink size={16} /> Mở trang QR
          </Button>
        )}
      </div>
    </div>
  )
}

function Outcome({ payment }: { payment: Payment }) {
  const messages: Partial<Record<Payment['status'], string>> = {
    PAID: 'Thanh toán thành công! Tiền được giữ an toàn cho đến khi bạn nhận đồ và bấm "Đã nhận được đồ".',
    RELEASE_PENDING: 'Giao dịch đã hoàn tất, CampusFlow đang chuyển tiền cho người bán.',
    SETTLED: 'Tiền đã được chuyển cho người bán.',
    REFUND_PENDING: `CampusFlow sẽ hoàn lại số tiền này cho người mua.${payment.note ? ` Lý do: ${payment.note}.` : ''}`,
    REFUNDED: 'Tiền đã được hoàn lại cho người mua.',
    FAILED: 'Thanh toán không thành công, bạn chưa bị trừ tiền. Có thể thử lại từ trang giao dịch.',
    EXPIRED: 'Phiên thanh toán đã hết hạn. Hãy bắt đầu lại từ trang giao dịch.',
  }
  return <p className="text-center text-sm text-slate-600">{messages[payment.status]}</p>
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-800">{value}</dd>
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
