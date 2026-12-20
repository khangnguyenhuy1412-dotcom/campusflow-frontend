import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError } from '../api/client'
import { states, walletApi, type Decision, type State, type Withdrawal } from '../api/wallet'
import { useAuth } from '../auth/useAuth'
import { PaymentDigestCard } from '../components/RiskDigestCards'
import { Button, ErrorBox, Modal, Skeleton } from '../components/ui'
import { OrderInfo, Pager } from '../components/WalletUI'
import { money, useWalletAction } from '../hooks/useWalletAction'
import { errorMessage } from '../lib/errors'
import { isAdmin } from '../lib/moderation'

const labels: Record<Decision, string> = {
  PROCESSING: 'Nhận chuyển khoản', REJECTED: 'Từ chối', REVIEW_REQUIRED: 'Giữ để tra soát',
  COMPLETED: 'Xác nhận đã chuyển', FAILED: 'Chuyển thất bại',
}

/** The next steps the server allows; only the admin who took a withdrawal up may finish it. */
function choices(o: Withdrawal, actor?: number): Decision[] {
  if (o.userId === actor) return []
  if (o.status === 'PENDING') return o.blockedReason ? ['REJECTED'] : ['PROCESSING', 'REJECTED']
  if (o.status === 'PROCESSING') return o.operatorId === actor ? ['COMPLETED', 'REVIEW_REQUIRED', 'FAILED'] : []
  return o.status === 'REVIEW_REQUIRED' ? ['COMPLETED', 'FAILED'] : []
}

/** /admin/finance: wallet totals and the withdrawals admins transfer by hand. */
export function FinancePage() {
  const { user } = useAuth()
  const permitted = isAdmin(user?.roles)
  const [page, setPage] = useState(0)
  const [filter, setFilter] = useState<State | ''>('')
  const [dialog, open] = useState<{ order: Withdrawal; status: Decision } | null>(null)
  const query = useQuery({
    queryKey: ['wallet', 'admin', filter, page],
    queryFn: () => walletApi.dashboard(page, filter || undefined),
    enabled: permitted, refetchInterval: 30000,
  })
  const action = useWalletAction(() => open(null), 'Đã cập nhật lệnh rút')
  if (!permitted) return <ErrorBox message="Chỉ quản trị viên được xem tài chính." />
  if (query.isError && (!query.data || (query.error instanceof ApiError && [401, 403].includes(query.error.status)))) return <ErrorBox message={errorMessage(query.error)} />
  if (!query.data) return <Skeleton className="h-72" />
  const { summary: s, withdrawals } = query.data
  const stats = [
    ['Trong ví người dùng', s.walletsAvailable], ['Đang chờ rút', s.walletsHeld], ['Tiền giao dịch đang giữ', s.escrowHeld], ['Đã chuyển', s.paidOut],
  ] as const
  return <section className="wf">
    <header className="wf-head"><div><span>Toàn hệ thống</span><h1>Tài chính</h1></div>
      <button onClick={() => void query.refetch()}>Làm mới ↻</button></header>
    <div className="wf-stats">{stats.map(([label, value]) => <div key={label}>{label}<strong>{money(value)}</strong></div>)}</div>
    <div className="wf-note">
      <strong>{s.pending} lệnh chờ duyệt · {s.processing} lệnh đang chuyển hoặc tra soát</strong>
      <p>Người mua trả qua payOS, tiền về tài khoản CampusFlow. Khi giao dịch xong, tiền vào ví người bán; người dùng tạo lệnh rút và admin chuyển khoản thủ công rồi ghi mã giao dịch ngân hàng.</p>
      <p>Không ai được tự duyệt lệnh rút của mình. Kiểm tra cảnh báo trước khi chuyển.</p>
    </div>
    {query.isError && <ErrorBox message={errorMessage(query.error)} />}
    <PaymentDigestCard />
    <div className="wf-tools">
      <select aria-label="Trạng thái" value={filter} onChange={e => { setFilter(e.target.value as State | ''); setPage(0) }}>
        <option value="">Mọi trạng thái (lệnh đang mở trước)</option>
        {Object.entries(states).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
    {withdrawals.map(o => <article key={o.id} className="wf-row">
      <OrderInfo order={o} admin />
      <div className="wf-tools">{choices(o, user?.id).map(status => <button key={status} disabled={action.isPending}
        onClick={() => open({ order: o, status })}>{labels[status]}</button>)}</div>
    </article>)}
    <Pager page={page} change={setPage} count={withdrawals.length} />
    {dialog && <Modal open title={labels[dialog.status]} onClose={() => !action.isPending && open(null)}>
      <form className="wf-form" onSubmit={e => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        action.mutate(() => walletApi.decide(dialog.order.id, dialog.status, String(form.get('note') ?? ''), String(form.get('reference') ?? '')))
      }}>
        <OrderInfo order={dialog.order} admin />
        {dialog.status === 'PROCESSING' ? <p>Sau khi nhận, chỉ bạn hoàn tất được lệnh này và người dùng không hủy được nữa. Hãy chuyển khoản đúng số tiền tới tài khoản trên.</p>
          : dialog.status === 'COMPLETED' ? <label>Mã giao dịch ngân hàng<input name="reference" required pattern="[A-Za-z0-9\-]{4,40}" placeholder="FT24123456789" /></label>
          : <><label>Lý do (gửi cho người dùng)<input name="note" required maxLength={220} /></label>
            <p>{dialog.status === 'REVIEW_REQUIRED' ? 'Tiền tiếp tục được giữ. Không chuyển lại khi chưa rõ kết quả lần trước.' : 'Số tiền trở lại số dư khả dụng của người dùng. Chỉ xác nhận khi chắc chắn chưa chuyển.'}</p></>}
        <Button type="submit" loading={action.isPending}>{labels[dialog.status]} · {money(dialog.order.amount)}</Button>
      </form>
    </Modal>}
  </section>
}
