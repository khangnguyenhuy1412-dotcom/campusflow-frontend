import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError } from '../api/client'
import { states, walletApi, type Withdrawal } from '../api/wallet'
import { FinanceAudit } from '../components/FinanceAudit'
import { AdminEscrows } from '../components/AdminEscrows'
import { useAuth } from '../auth/useAuth'
import { Button, ErrorBox, Modal, Skeleton, Tabs } from '../components/ui'
import { Events, OrderInfo, Pager } from '../components/WalletUI'
import { money, useWalletAction } from '../hooks/useWalletAction'
import { errorMessage } from '../lib/errors'
import { isAdmin } from '../lib/moderation'

type Tab = 'audit' | 'escrows' | 'withdrawals' | 'wallets' | 'events'
const labels = {
  PROCESSING: 'Duyệt và tiếp nhận', REJECTED: 'Từ chối', REVIEW_REQUIRED: 'Giữ để tra soát',
  COMPLETED: 'Xác nhận đã chi', FAILED: 'Xác nhận chưa chi',
}
type Decision = keyof typeof labels

function choices(o: Withdrawal, actor?: number): Decision[] {
  if (o.status === 'PENDING') return ['PROCESSING', 'REJECTED']
  if (o.operatorId !== actor) return []
  if (o.status === 'PROCESSING') return ['COMPLETED', 'REVIEW_REQUIRED', 'FAILED']
  return o.status === 'REVIEW_REQUIRED' ? ['COMPLETED', 'FAILED'] : []
}

export function FinancePage() {
  const { user } = useAuth()
  const client = useQueryClient()
  const permitted = isAdmin(user?.roles)
  const [page, setPage] = useState(0)
  const [tab, setTab] = useState<Tab>('withdrawals')
  const [auditRef, setAuditRef] = useState('')
  const inspect = (ref: string) => {
    setAuditRef(ref)
    setTab('audit')
    setPage(0)
  }
  const [filter, setFilter] = useState('')
  const [owner, setOwner] = useState('')
  const [dialog, open] = useState<{ order: Withdrawal; status: Decision } | null>(null)
  const state = tab === 'withdrawals' && filter || undefined
  const query = useQuery({
    queryKey: ['sim-wallet', 'admin', user?.id, owner, state, page],
    queryFn: () => walletApi.dashboard(page, state, owner || undefined),
    enabled: permitted, refetchInterval: 30000,
  })
  const action = useWalletAction(() => { open(null); setPage(0) })
  if (!permitted) return <ErrorBox message="Chỉ quản trị viên được xem tài chính." />
  if (query.isError && (!query.data || (query.error instanceof ApiError && [401, 403].includes(query.error.status)))) return <ErrorBox message={errorMessage(query.error)} />
  if (!query.data) return <Skeleton className="h-72" />
  const { summary: s, withdrawals, wallets, events } = query.data
  const stats = [
    ['Đã cấp', s.funded], ['Khả dụng', s.available], ['Chờ rút', s.held], ['Đã chi', s.paid],
  ] as const
  return <section className="wf">
    <header className="wf-head"><div><span>Toàn hệ thống / Mô phỏng</span><h1>Tài chính</h1></div>
      <button onClick={() => { void query.refetch(); void client.invalidateQueries({ queryKey: ['sim-wallet','escrows'] }); void client.invalidateQueries({ queryKey: ['sim-wallet','audit'] }) }}>Làm mới ↻</button></header>
    <div className="wf-stats">{stats.map(([label, value]) => <div key={label}>{label}<strong>{money(value)}</strong></div>)}</div>
    <div className="wf-note">
      <strong>{s.discrepancies ? s.discrepancies + ' ví lệch số dư' : 'Sổ ví khớp số dư'} · {s.pending} lệnh chờ duyệt</strong>
      <p>Đã ghi có từ giao dịch {money(s.distributed ?? 0)} · Còn giữ trung gian {money(s.escrowHeld ?? 0)}</p>
      <p>Tiền mẫu đã cấp + tiền đã ghi có = khả dụng + chờ rút + đã chi. Chỉ mô phỏng.</p>
    </div>
    {query.isError && <ErrorBox message={errorMessage(query.error)} />}
    <Tabs<Tab> value={tab} onChange={v => { setTab(v); setAuditRef(''); setPage(0) }} tabs={[
      { value: 'withdrawals', label: 'Lệnh rút' }, { value: 'escrows', label: 'Trung gian' }, { value: 'audit', label: 'Đối soát' }, { value: 'wallets', label: 'Ví người dùng' }, { value: 'events', label: 'Nhật ký' },
    ]} />
    {tab === 'audit' ? <FinanceAudit initialSearch={auditRef} /> : tab === 'escrows' ? <AdminEscrows inspect={inspect} /> : <>
    <div className="wf-tools">
      {tab === 'withdrawals' && <select aria-label="Trạng thái" value={filter} onChange={e => { setFilter(e.target.value); setPage(0) }}>
        <option value="">Mọi trạng thái</option>
        {Object.entries(states).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>}
      <form key={owner} className="wf-tools" onSubmit={e => {
        e.preventDefault()
        setOwner(String(new FormData(e.currentTarget).get('userId')))
        setPage(0)
      }}>
        <input aria-label="Mã người dùng" name="userId" inputMode="numeric" pattern="[1-9][0-9]{0,14}" placeholder="Mã người dùng" defaultValue={owner} />
        <button>Lọc</button>
        {owner && <button type="button" onClick={() => { setOwner(''); setPage(0) }}>Bỏ lọc #{owner}</button>}
      </form>
    </div>
    {tab === 'events' && <Events rows={events} admin />}
    {tab === 'wallets' && wallets.slice(0, 20).map(w => <article key={w.userId} className="wf-row">
      <div><strong>#{w.userId} · {w.name}</strong><p>{money(w.available)} khả dụng · {money(w.held)} chờ rút</p></div>
      <div className="wf-tools"><button onClick={() => inspect('U-' + w.userId)}>Đối soát ví</button><button onClick={() => { setOwner(String(w.userId)); setPage(0); setTab('events') }}>Xem nhật ký →</button></div>
    </article>)}
    {tab === 'withdrawals' && withdrawals.slice(0, 20).map(o => <article key={o.id} className="wf-row">
      <div><small>#{o.userId} · {o.name}</small><OrderInfo order={o} /></div>
      <div className="wf-tools"><button onClick={() => inspect('WD' + o.id)}>Đối soát lệnh</button>{choices(o, user?.id).map(status => <button key={status} disabled={action.isPending}
        onClick={() => open({ order: o, status })}>{labels[status]}</button>)}</div>
    </article>)}
    <Pager page={page} change={setPage} count={query.data[tab].length} />
    </>}
    {dialog && <Modal open title={labels[dialog.status]} onClose={() => !action.isPending && open(null)}>
      <form className="wf-form" onSubmit={e => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        action.mutate(() => walletApi.process(dialog.order.id, dialog.status, String(form.get('note') ?? ''), String(form.get('reference') ?? '')))
      }}>
        <OrderInfo order={dialog.order} />
        {dialog.status === 'PROCESSING' ? <p>Chỉ bạn có thể hoàn tất lệnh sau khi tiếp nhận. Chủ ví không thể hủy nữa.</p>
          : dialog.status === 'COMPLETED' ? <label>Mã chi mô phỏng<input name="reference" required pattern="SIM-[A-Za-z0-9\-]{4,32}" placeholder="SIM-0001" /></label>
          : <><label>Lý do<input name="note" required maxLength={220} /></label>
            <p>{dialog.status === 'REVIEW_REQUIRED' ? 'Tiền tiếp tục được giữ. Không chi lại khi kết quả chưa rõ.' : 'Số tiền sẽ được trả về số dư khả dụng. Chỉ xác nhận nếu chưa chi.'}</p></>}
        <Button type="submit" loading={action.isPending}>{labels[dialog.status]} · {money(dialog.order.amount)}</Button>
      </form>
    </Modal>}
  </section>
}
