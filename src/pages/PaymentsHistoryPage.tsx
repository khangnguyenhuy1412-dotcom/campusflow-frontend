import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { paymentsApi } from '../api/endpoints'
import { Pagination } from '../components/Pagination'
import { Badge, Card, EmptyState, ErrorBox, PageHeader, Skeleton } from '../components/ui'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { formatPrice, timeAgo } from '../lib/format'
import { PAYMENT_STATUS_LABELS, PAYMENT_STATUS_TONES } from '../lib/payments'

/** /me/payments: online payments as buyer or seller. */
export function PaymentsHistoryPage() {
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page')) || 0
  const payments = useQuery({ queryKey: ['payments', 'history', page], queryFn: () => paymentsApi.history(page), placeholderData: keepPreviousData })

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Lịch sử thanh toán" subtitle="Các khoản bạn đã trả hoặc nhận qua thanh toán trực tuyến (giả lập)." />
      {payments.isPending ? (
        <Skeleton className="h-40" />
      ) : payments.isError ? (
        <ErrorBox message={errorMessage(payments.error)} />
      ) : payments.data.content.length === 0 ? (
        <EmptyState icon={<Wallet size={26} />} title="Chưa có thanh toán nào" description="Khi mua món đồ có giá, bạn có thể thanh toán trực tuyến sau khi người bán chấp nhận yêu cầu." />
      ) : (
        <>
          <Card className="divide-y divide-slate-100 overflow-hidden p-0">
            {payments.data.content.map((payment) => (
              <Link key={payment.id} to={`/exchanges/${payment.exchangeRequestId}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50">
                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', payment.payer ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600')}>
                  {payment.payer ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{payment.itemTitle}</p>
                  <p className="truncate text-xs text-slate-500">
                    {payment.payer ? `Trả cho ${payment.payeeName}` : `Nhận từ ${payment.payerName}`} · {timeAgo(payment.createdAt)} · {payment.txnRef}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={cn('font-semibold tabular-nums', payment.payer ? 'text-slate-900' : 'text-emerald-600')}>
                    {payment.payer ? '−' : '+'}
                    {formatPrice(payment.amount)}
                  </p>
                  <Badge tone={PAYMENT_STATUS_TONES[payment.status]}>{PAYMENT_STATUS_LABELS[payment.status]}</Badge>
                </div>
              </Link>
            ))}
          </Card>
          <Pagination page={payments.data.page} totalPages={payments.data.totalPages} onChange={(next) => setParams(next ? { page: String(next) } : {})} />
        </>
      )}
    </div>
  )
}
