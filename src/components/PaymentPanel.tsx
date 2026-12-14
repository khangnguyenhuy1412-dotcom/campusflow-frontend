import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock, CreditCard, ExternalLink, Info, Landmark, Loader2, Lock, ShieldCheck } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { paymentsApi } from '../api/endpoints'
import type { ExchangeRequest, Payment } from '../api/types'
import { errorMessage } from '../lib/errors'
import { formatPrice } from '../lib/format'
import { isExternalCheckout, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_TONES } from '../lib/payments'
import { Badge, Button, Card } from './ui'

/** How often the deal page asks whether the buyer's transfer arrived while the QR is shown. */
const CHECK_EVERY_MS = 4000

/**
 * Online payment for an accepted SALE deal, in one step: the buyer presses "Thanh toán", scans the
 * VietQR shown right here with their banking app, and the page notices the transfer by itself. The
 * money is held until the buyer confirms receipt and refunded if the deal is cancelled. Optional for
 * meetups (cash still works), required for shipping and for listings that only take prepaid buyers,
 * which must be paid before `payBy` or the deal is cancelled.
 */
export function PaymentPanel({ request, isBuyer }: { request: ExchangeRequest; isBuyer: boolean }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const shipping = request.deliveryMethod === 'SHIPPING'
  const prepaid = shipping || request.payBy !== null
  const payment = useQuery({
    queryKey: ['payment', request.id],
    queryFn: async () => (await paymentsApi.latest(request.id)) ?? null,
  })
  const latest = payment.data

  const onPaymentUpdate = (updated: Payment) => {
    const before = queryClient.getQueryData<Payment | null>(['payment', request.id])
    queryClient.setQueryData(['payment', request.id], updated)
    if (before?.status === 'PENDING' && updated.status === 'PAID') {
      toast.success('Đã nhận được tiền! CampusFlow giữ tiền đến khi bạn nhận đồ.')
      // The deal now knows it was paid (a shipping seller can ship)
      void queryClient.invalidateQueries({ queryKey: ['exchanges', 'detail', request.id] })
    }
  }

  const start = useMutation({
    mutationFn: () => paymentsApi.start(request.id),
    onSuccess: (started) => {
      queryClient.setQueryData(['payment', request.id], started)
      if (started.qrCode || !started.checkoutUrl) return
      // No QR to show here (simulator, or payOS without QR data): finish on the checkout page
      if (isExternalCheckout(started.checkoutUrl)) window.location.assign(started.checkoutUrl)
      else navigate(started.checkoutUrl)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  // REFUND_PENDING while the deal is still open = a transfer with the wrong amount: the buyer can pay again
  const canPay =
    isBuyer &&
    request.status === 'ACCEPTED' &&
    !request.shippedAt &&
    (!latest || ['FAILED', 'EXPIRED', 'PENDING', 'REFUND_PENDING'].includes(latest.status))
  const showQr = isBuyer && latest?.status === 'PENDING' && !!latest.qrCode
  if (payment.isPending || (!latest && !canPay && !(prepaid && request.status === 'ACCEPTED'))) return null
  const amount = !latest || latest.status === 'PENDING' ? (request.amountDue ?? request.agreedPrice ?? request.item.price) : latest.amount

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <CreditCard size={20} />
        </span>
        {/* basis-52: on phones the status badge wraps below instead of squeezing the text */}
        <div className="min-w-0 flex-1 basis-52">
          <p className="font-semibold">{prepaid ? 'Thanh toán trước' : 'Thanh toán trực tuyến'}</p>
          <p className="text-sm text-slate-500">
            {formatPrice(amount)}
            {shipping && ' (chưa gồm phí ship, người nhận trả cho shipper)'}
            {' · '}tiền được giữ đến khi người mua nhận đồ
          </p>
        </div>
        {latest && <Badge tone={PAYMENT_STATUS_TONES[latest.status]}>{PAYMENT_STATUS_LABELS[latest.status]}</Badge>}
      </div>

      {showQr && latest && <QrCheckout payment={latest} onUpdate={onPaymentUpdate} onRenew={() => start.mutate()} renewing={start.isPending} />}

      {prepaid && request.status === 'ACCEPTED' && !request.paidAt && request.payBy && (
        <PayDeadline payBy={request.payBy} isBuyer={isBuyer} shipping={shipping} />
      )}
      {latest?.status === 'PAID' && (
        <p className="flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-800">
          <Lock size={16} className="mt-0.5 shrink-0" />
          {isBuyer
            ? 'Bạn đã thanh toán. CampusFlow giữ tiền và chỉ chuyển cho người bán sau khi bạn bấm "Đã nhận được đồ". Có vấn đề thì bấm "Báo vấn đề".'
            : shipping
              ? 'Người mua đã thanh toán. Hãy gửi hàng trong 3 ngày và nhập mã vận đơn; tiền được chuyển cho bạn khi người mua nhận hàng.'
              : 'Người mua đã thanh toán. CampusFlow sẽ chuyển tiền cho bạn sau khi người mua xác nhận đã nhận đồ (hoặc 3 ngày sau khi bạn báo đã giao, nếu họ không phản hồi).'}
        </p>
      )}
      {latest?.status === 'RELEASE_PENDING' && (
        <p className="flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-800">
          <Clock size={16} className="mt-0.5 shrink-0" />
          {latest.refundAmount !== null
            ? isBuyer
              ? `Đã hoàn ${formatPrice(latest.refundAmount)} cho bạn theo kết luận của ban quản trị; phần còn lại đang được chuyển cho người bán.`
              : `Theo kết luận của ban quản trị, ${formatPrice(latest.refundAmount)} được hoàn cho người mua; CampusFlow đang chuyển phần còn lại cho bạn.`
            : isBuyer
              ? 'Giao dịch hoàn tất. CampusFlow đang chuyển tiền cho người bán.'
              : 'Giao dịch hoàn tất. CampusFlow đang chuyển tiền cho bạn.'}
        </p>
      )}
      {latest?.status === 'RELEASE_PENDING' && !isBuyer && <PayoutAccountHint purpose="nhận tiền bán hàng" />}
      {latest?.status === 'REFUND_PENDING' && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          <Clock size={16} className="mt-0.5 shrink-0" />
          <span>
            {latest.refundAmount !== null
              ? isBuyer
                ? `CampusFlow sẽ hoàn ${formatPrice(latest.refundAmount)} cho bạn, phần còn lại chuyển cho người bán.`
                : `${formatPrice(latest.refundAmount)} sẽ được hoàn cho người mua, phần còn lại chuyển cho bạn sau đó.`
              : isBuyer
                ? 'CampusFlow sẽ hoàn lại tiền cho bạn.'
                : 'Khoản tiền này sẽ được hoàn lại cho người mua.'}
            {latest.note && <> Lý do: {latest.note}.</>}
          </span>
        </p>
      )}
      {latest?.status === 'REFUND_PENDING' && isBuyer && <PayoutAccountHint purpose="nhận tiền hoàn" />}
      {latest?.status === 'SETTLED' && (
        <p className="flex flex-wrap items-center gap-2 text-sm text-emerald-700">
          <ShieldCheck size={16} /> {isBuyer ? 'Tiền đã được chuyển cho người bán.' : 'Tiền đã được chuyển cho bạn.'}
          {latest.payoutReference && <span className="text-slate-500">Mã GD {latest.payoutReference}</span>}
          {latest.refundAmount !== null && (
            <span className="basis-full text-slate-600">
              Người mua được hoàn {formatPrice(latest.refundAmount)}
              {latest.refundReference && <> (mã GD {latest.refundReference})</>}.
            </span>
          )}
        </p>
      )}
      {latest?.status === 'REFUNDED' && (
        <p className="text-sm text-slate-600">
          Tiền đã được hoàn lại cho người mua.{latest.refundReference && <> Mã giao dịch {latest.refundReference}.</>}
        </p>
      )}

      {canPay && !showQr && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <p className="flex flex-1 basis-60 items-start gap-1.5 text-xs text-slate-500">
            <Info size={14} className="mt-0.5 shrink-0" />
            {shipping
              ? 'Quét mã QR bằng app ngân hàng. Người bán chỉ gửi hàng sau khi bạn thanh toán; nếu họ không gửi trong 3 ngày, bạn được hoàn tiền.'
              : prepaid
                ? 'Người bán chỉ nhận người thanh toán trước. Tiền được CampusFlow giữ đến khi bạn nhận đồ; giao dịch hủy thì bạn được hoàn tiền.'
                : 'Không bắt buộc: bạn vẫn có thể trả tiền mặt khi gặp. Quét mã QR bằng app ngân hàng, tiền được giữ đến khi bạn nhận đồ.'}
          </p>
          <Button loading={start.isPending} onClick={() => start.mutate()}>
            <CreditCard size={16} /> {latest?.status === 'PENDING' ? 'Tiếp tục thanh toán' : `Thanh toán ${formatPrice(amount)}`}
          </Button>
        </div>
      )}
    </Card>
  )
}

/** Prepaid deals are cancelled when not paid in time, and the late buyer gets a strike. */
function PayDeadline({ payBy, isBuyer, shipping }: { payBy: string; isBuyer: boolean; shipping: boolean }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000)
    return () => window.clearInterval(timer)
  }, [])
  const left = new Date(payBy).getTime() - now
  const hours = Math.max(0, Math.floor(left / 3600000))
  const minutes = Math.max(0, Math.floor((left % 3600000) / 60000))
  const remaining = left <= 0 ? 'đã hết hạn' : `còn ${hours} giờ ${minutes} phút`
  return (
    <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
      <Clock size={16} className="mt-0.5 shrink-0" />
      {isBuyer
        ? `Hạn thanh toán: ${new Date(payBy).toLocaleString('vi-VN')} (${remaining}). Quá hạn, giao dịch tự hủy và tính là một lần bùng hàng.`
        : `Đang chờ người mua thanh toán (${remaining}). ${shipping ? 'Chỉ gửi hàng sau khi thấy "Đã thanh toán".' : 'Chỉ giao đồ sau khi thấy "Đã thanh toán".'} Quá hạn, giao dịch tự hủy.`}
    </p>
  )
}

/** The VietQR right in the deal page, with a countdown; checks every few seconds whether the money arrived. */
function QrCheckout({
  payment,
  onUpdate,
  onRenew,
  renewing,
}: {
  payment: Payment
  onUpdate: (updated: Payment) => void
  onRenew: () => void
  renewing: boolean
}) {
  const [image, setImage] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const qr = payment.qrCode

  useEffect(() => {
    if (!qr) return
    let active = true
    QRCode.toDataURL(qr, { margin: 1, width: 480, errorCorrectionLevel: 'M' })
      .then((url) => {
        if (active) setImage(url)
      })
      .catch(() => {
        if (active) setImage(null)
      })
    return () => {
      active = false
    }
  }, [qr])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Only while the tab is visible: a forgotten tab does not keep asking payOS
  useQuery({
    queryKey: ['payment-check', payment.txnRef],
    queryFn: async () => {
      const updated = await paymentsApi.check(payment.txnRef)
      onUpdate(updated)
      return updated.status
    },
    refetchInterval: (query) => (query.state.data === 'PENDING' || query.state.data === undefined ? CHECK_EVERY_MS : false),
    refetchIntervalInBackground: false,
    gcTime: 0,
  })

  const left = Math.max(0, new Date(payment.expiresAt).getTime() - now)
  const minutes = Math.floor(left / 60000)
  const seconds = Math.floor((left % 60000) / 1000)

  if (left === 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-4 text-sm">
        <span className="text-slate-600">Mã QR đã hết hạn. Nếu bạn đã chuyển khoản, tiền vẫn được ghi nhận; nếu chưa, tạo mã mới.</span>
        <Button loading={renewing} onClick={onRenew}>
          Tạo mã mới
        </Button>
      </div>
    )
  }

  return (
    <div className="grid gap-4 rounded-2xl border border-brand-100 bg-brand-50/40 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="mx-auto flex h-56 w-56 items-center justify-center rounded-xl bg-white p-2 shadow-card">
        {image ? <img src={image} alt="Mã VietQR để chuyển khoản" className="h-full w-full" /> : <Loader2 className="animate-spin text-brand-500" />}
      </div>
      <div className="space-y-2 text-sm">
        <p className="text-2xl font-bold text-brand-700">{formatPrice(payment.amount)}</p>
        <ol className="list-decimal space-y-1 pl-5 text-slate-700">
          <li>Mở app ngân hàng, chọn quét mã QR.</li>
          <li>Giữ nguyên số tiền và nội dung chuyển khoản.</li>
          <li>Xác nhận chuyển: trang này tự cập nhật khi tiền về.</li>
        </ol>
        <p className="flex items-center gap-2 font-medium text-slate-600">
          <Loader2 size={14} className="animate-spin" /> Đang chờ tiền về · còn {minutes}:{String(seconds).padStart(2, '0')}
        </p>
        {payment.checkoutUrl && (
          <a href={payment.checkoutUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-700 hover:underline">
            Không quét được? Mở trang thanh toán payOS <ExternalLink size={12} />
          </a>
        )}
      </div>
    </div>
  )
}

/** Refunds and payouts are transferred by hand to the user's bank account; nudge them to add one. */
function PayoutAccountHint({ purpose }: { purpose: string }) {
  const account = useQuery({ queryKey: ['payout-account'], queryFn: async () => (await paymentsApi.payoutAccount()) ?? null })
  if (account.isPending) return null
  if (account.data) {
    return (
      <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Landmark size={14} /> Tiền sẽ chuyển vào {account.data.bankName} {account.data.accountNumber} ({account.data.accountHolder}).
        <Link to="/settings#payout" className="font-medium text-brand-700 hover:underline">
          Đổi
        </Link>
      </p>
    )
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 p-3 text-sm">
      <span className="flex items-center gap-2 text-amber-800">
        <Landmark size={16} /> Thêm tài khoản ngân hàng để {purpose}.
      </span>
      <Link to="/settings#payout" className="font-semibold text-brand-700 hover:underline">
        Thêm tài khoản →
      </Link>
    </div>
  )
}
