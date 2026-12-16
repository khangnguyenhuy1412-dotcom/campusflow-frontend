import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, Landmark, TriangleAlert, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { adminApi } from '../../api/endpoints'
import type { PayoutQueueEntry } from '../../api/types'
import { PaymentDigestCard } from '../../components/RiskDigestCards'
import { Button, Card, EmptyState, ErrorBox, Field, PageHeader, Skeleton, Tabs } from '../../components/ui'
import { errorMessage } from '../../lib/errors'
import { formatDateTime, formatPrice } from '../../lib/format'
import { PAYOUT_RISK_HINTS, PAYOUT_RISK_LABELS } from '../../lib/payments'

type Kind = 'refund' | 'payout' | 'held'

/**
 * Money held by the platform that has to leave by hand: refunds to buyers and payouts to sellers.
 * The admin transfers from the platform's bank account, then records the bank reference here.
 */
export function AdminPayoutsPage() {
  const [kind, setKind] = useState<Kind>('refund')
  const queue = useQuery({ queryKey: ['admin', 'payouts', kind], queryFn: () => (kind === 'held' ? adminApi.heldPayouts() : adminApi.payouts(kind)) })

  return (
    <div>
      <PageHeader
        title="Hàng chờ tiền"
        subtitle="Chuyển khoản từ tài khoản CampusFlow bằng app ngân hàng, rồi nhập mã giao dịch để ghi nhận. Mọi lần chuyển đều vào nhật ký."
      />
      <PaymentDigestCard />
      <div className="mb-4 mt-4">
        <Tabs<Kind>
          value={kind}
          onChange={setKind}
          tabs={[
            { value: 'refund', label: 'Cần hoàn cho người mua' },
            { value: 'payout', label: 'Cần chi cho người bán' },
            { value: 'held', label: 'Đang chờ kết luận' },
          ]}
        />
      </div>
      {kind === 'held' && (
        <p className="mb-3 rounded-xl bg-mist p-3 text-sm text-slate-600">
          Các khoản này còn báo cáo vấn đề đang mở nên không chi được và không nằm trong danh sách chi. Kết luận vụ việc (Hỗ trợ / Trả hàng)
          xong thì khoản tiền tự chuyển sang đúng danh sách.
        </p>
      )}
      {queue.isPending ? (
        <Skeleton className="h-64" />
      ) : queue.isError ? (
        <ErrorBox message={errorMessage(queue.error)} />
      ) : queue.data.length === 0 ? (
        <EmptyState icon={<Wallet size={26} />} title={kind === 'held' ? 'Không có khoản nào đang bị giữ' : 'Không có khoản nào đang chờ'} />
      ) : (
        <div className="space-y-3">
          {queue.data.map((entry) => (
            <PayoutRow key={entry.paymentId} entry={entry} />
          ))}
        </div>
      )}
    </div>
  )
}

/** Vietnamese error texts for the server's reasons (the server answers in English). */
function blockedText(reason: string): string {
  if (reason.includes('not added a bank account')) return 'Người nhận chưa thêm tài khoản ngân hàng (đã được nhắc qua thông báo).'
  if (reason.includes('no longer matches')) return 'Họ tên đã đổi, chủ tài khoản không còn khớp: người nhận cần lưu lại tài khoản.'
  if (reason.includes('changed recently')) return 'Tài khoản vừa được thêm/đổi: kiểm tra kỹ trước khi chi.'
  if (reason.includes('problem about this deal')) return 'Giao dịch còn báo cáo vấn đề đang mở: xử lý và đóng trước khi chi.'
  return reason
}

function PayoutRow({ entry }: { entry: PayoutQueueEntry }) {
  const queryClient = useQueryClient()
  const [reference, setReference] = useState('')
  const amount = entry.transferAmount
  const received = entry.paidAmount ?? entry.amount
  const done = useMutation({
    mutationFn: () => adminApi.payoutDone(entry.paymentId, reference.trim()),
    onSuccess: () => {
      toast.success(entry.refund ? 'Đã ghi nhận hoàn tiền' : 'Đã ghi nhận chi tiền')
      void queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const copy = (text: string, label: string) => {
    void navigator.clipboard.writeText(text)
    toast.success(`Đã sao chép ${label}`)
  }
  const transferNote = `CampusFlow ${entry.refund ? 'hoan tien' : 'thanh toan'} ${entry.txnRef}`

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-2xl font-bold text-brand-700">{formatPrice(amount)}</p>
          {amount !== received && <p className="text-xs font-medium text-amber-700">Chia tiền theo kết luận vụ việc · tổng đã nhận {formatPrice(received)}</p>}
          <p className="text-sm text-slate-600">
            {entry.refund ? 'Hoàn cho' : 'Chi cho'} <b>{entry.recipientName}</b> ({entry.recipientEmail}) ·{' '}
            <Link to={`/exchanges/${entry.exchangeRequestId}`} className="text-brand-700 hover:underline">
              {entry.itemTitle}
            </Link>
          </p>
          <p className="text-xs text-slate-500">
            {entry.txnRef}
            {entry.paidAt && <> · tiền về {formatDateTime(entry.paidAt)}</>}
            {entry.gatewayReference && <> · mã NH {entry.gatewayReference}</>}
          </p>
          {entry.note && <p className="mt-1 text-xs text-amber-700">Lý do: {entry.note}</p>}
        </div>
        {entry.openProblems > 0 && (
          <span className="flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
            <TriangleAlert size={14} /> {entry.openProblems} báo cáo đang mở
          </span>
        )}
      </div>

      {(entry.riskFlags ?? []).length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-medium text-slate-500">Cần xem kỹ:</span>
          {entry.riskFlags.map((flag) => (
            <span key={flag} title={PAYOUT_RISK_HINTS[flag]} className="rounded-full bg-rose-50 px-2.5 py-0.5 font-medium text-rose-700 ring-1 ring-rose-100">
              {PAYOUT_RISK_LABELS[flag]}
            </span>
          ))}
        </div>
      )}

      {entry.account ? (
        <div className="grid gap-2 rounded-xl bg-mist p-3 text-sm sm:grid-cols-3">
          <p className="flex items-center gap-2">
            <Landmark size={16} className="text-brand-600" /> {entry.account.bankName}
          </p>
          <button type="button" className="flex items-center gap-1 text-left font-mono font-semibold hover:text-brand-700" onClick={() => copy(entry.account?.accountNumber ?? '', 'số tài khoản')}>
            {entry.account.accountNumber} <Copy size={12} />
          </button>
          <p className="font-medium">{entry.account.accountHolder}</p>
          <button type="button" className="flex items-center gap-1 text-left text-xs text-slate-500 hover:text-brand-700 sm:col-span-3" onClick={() => copy(transferNote, 'nội dung chuyển khoản')}>
            Nội dung: {transferNote} <Copy size={12} />
          </button>
        </div>
      ) : null}

      {entry.blockedReason ? (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{blockedText(entry.blockedReason)}</p>
      ) : (
        <div className="flex flex-wrap items-end gap-2 border-t border-line pt-3">
          <div className="min-w-60 flex-1">
            <Field
              label="Mã giao dịch ngân hàng sau khi chuyển"
              value={reference}
              maxLength={100}
              onChange={(event) => setReference(event.target.value)}
              placeholder="Ví dụ FT24350123456"
            />
          </div>
          <Button
            loading={done.isPending}
            disabled={!reference.trim()}
            onClick={() =>
              window.confirm(`Bạn đã chuyển ${formatPrice(amount)} cho ${entry.recipientName} (${entry.account?.bankName} ${entry.account?.accountNumber})?`) &&
              done.mutate()
            }
          >
            {entry.refund ? 'Đã hoàn tiền' : 'Đã chi tiền'}
          </Button>
        </div>
      )}
    </Card>
  )
}
