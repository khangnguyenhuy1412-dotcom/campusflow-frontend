import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, Eye, EyeOff, Landmark, Plus } from 'lucide-react'
import { useState } from 'react'
import { walletApi, type Bank } from '../api/wallet'
import { useAuth } from '../auth/useAuth'
import { Button, ErrorBox, Modal, Skeleton, Tabs } from '../components/ui'
import { Events, OrderInfo, Pager } from '../components/WalletUI'
import { money, useWalletAction } from '../hooks/useWalletAction'
import { errorMessage } from '../lib/errors'

type Tab = 'orders' | 'banks' | 'history'
type Dialog = 'add' | 'withdraw' | Bank

function WithdrawalForm({ banks, available, busy, submit }: {
  banks: Bank[]; available: number; busy: boolean; submit: (job: () => Promise<void>) => void
}) {
  const [id, setId] = useState(banks[0]?.id)
  const [amount, setAmount] = useState('')
  const [key, setKey] = useState(() => crypto.randomUUID())
  const [confirm, setConfirm] = useState(false)
  const bank = banks.find(b => b.id === id)
  const valid = bank && /^[1-9][0-9]{0,15}$/.test(amount) && Number(amount) <= available
  function change(value: string) {
    setAmount(value)
    setKey(crypto.randomUUID())
  }
  return <form className="wf-form" onSubmit={e => {
    e.preventDefault()
    if (!valid || busy) return
    if (!confirm) { setConfirm(true); return }
    submit(() => walletApi.withdraw(id, amount, key))
  }}>
    <label>Ngân hàng nhận
      <select disabled={confirm || busy} value={id} onChange={e => { setId(Number(e.target.value)); change(amount) }}>
        {banks.map(b => <option key={b.id} value={b.id}>{b.bank} · {b.number} · {b.holder}</option>)}
      </select>
    </label>
    <label>Số tiền rút (VNĐ)
      <input required inputMode="numeric" maxLength={16} disabled={confirm || busy} value={amount}
        onChange={e => change(e.target.value)} placeholder="Nhập số tiền nguyên" />
    </label>
    {!confirm && <div className="wf-tools">Có thể rút {money(available)}
      <button type="button" onClick={() => change(String(available))}>Rút tất cả</button></div>}
    {!bank && <p role="alert">Tài khoản đã thay đổi. Hãy mở lại yêu cầu.</p>}
    {amount && !valid && <p role="alert">Nhập số nguyên từ 1 đến {money(available)}.</p>}
    {valid && <div className="wf-note">
      <strong>{bank.holder} · {bank.number}</strong>
      <p>Phí 0 ₫ · Còn lại {money(available - Number(amount))}</p>
      {confirm && <p>Tiền sẽ được giữ ngay. Bạn có thể hủy trước khi admin tiếp nhận.</p>}
    </div>}
    <Button type="submit" loading={busy} disabled={!valid}>{confirm ? 'Xác nhận rút ' + money(Number(amount)) : 'Kiểm tra yêu cầu'}</Button>
    {confirm && <button type="button" disabled={busy} onClick={() => setConfirm(false)}>Sửa yêu cầu</button>}
  </form>
}

export function WalletPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(0)
  const [tab, setTab] = useState<Tab>('orders')
  const [hidden, setHidden] = useState(false)
  const [dialog, open] = useState<Dialog | null>(null)
  const query = useQuery({ queryKey: ['sim-wallet', user?.id, page], queryFn: () => walletApi.member(page), refetchInterval: 30000 })
  const action = useWalletAction(() => {
    if (dialog === 'withdraw') setTab('orders')
    open(null)
    setPage(0)
  })
  if (query.isError && !query.data) return <ErrorBox message={errorMessage(query.error)} />
  if (!query.data) return <Skeleton className="h-72" />
  const { balance, banks, withdrawals, events } = query.data
  const edit = typeof dialog === 'object' ? dialog : null
  const busy = action.isPending
  const format = (n: number) => hidden ? '••••••' : money(n)
  return <section className="wf wf-member">
    <header className="wf-head"><div><span>CampusFlow / Mô phỏng</span><h1>Ví của tôi</h1></div>
      <button onClick={() => query.refetch()}>Làm mới ↻</button></header>
    <div className="wf-hero">
      <div className="wf-card">
        <button className="flex items-center gap-3" onClick={() => setHidden(!hidden)}>
          Số dư khả dụng {hidden ? <Eye size={18} aria-label="Hiện số dư" /> : <EyeOff size={18} aria-label="Ẩn số dư" />}
        </button>
        <div className="wf-value">{format(balance.available)}</div>
        <div className="wf-bottom"><span>Chờ rút · {format(balance.held)}</span>
          <button disabled={busy || (banks.length > 0 && !balance.available)} onClick={() => open(banks.length ? 'withdraw' : 'add')}>
            {banks.length ? 'Rút tiền' : 'Thêm ngân hàng'} <ArrowUpRight size={17} /></button></div>
      </div>
      <aside className="wf-side"><Landmark size={26} strokeWidth={1.4} />
        <h2>{banks[0]?.bank ?? 'Ví thử nghiệm'}</h2>
        {banks[0] && <strong>{banks[0].number} · Mặc định</strong>}
        <p>Chỉ dùng dữ liệu mẫu. Không chuyển tiền thật hoặc quy đổi Campus Points.</p>
        {!balance.funded ? <Button loading={busy} onClick={() => action.mutate(walletApi.demo)}>Nhận 500.000 ₫ mẫu một lần</Button>
          : <button onClick={() => { setTab('banks'); setPage(0) }}>Quản lý ngân hàng →</button>}
      </aside>
    </div>
    {query.isError && <ErrorBox message={errorMessage(query.error)} />}
    <div className="wf-note grid gap-4 sm:grid-cols-3">
      <div>Tiền mua đang giữ<strong className="block">{format(query.data.buying ?? 0)}</strong></div>
      <div>Bán hàng chờ giải ngân<strong className="block">{format(query.data.selling ?? 0)}</strong></div>
      <div>Đang tra soát, khiếu nại<strong className="block">{format(query.data.frozen ?? 0)}</strong></div>
      <p className="sm:col-span-3">Các khoản đang giữ chưa thể rút. Tiền bán được giải ngân sau 72 giờ từ lúc xác nhận mã nếu không có khiếu nại.</p>
    </div>
    <Tabs<Tab> value={tab} onChange={v => { setTab(v); setPage(0) }} tabs={[
      { value: 'orders', label: 'Yêu cầu rút' }, { value: 'history', label: 'Biến động' }, { value: 'banks', label: 'Ngân hàng' },
    ]} />
    {tab === 'banks' ? <>
      <div className="wf-tools"><Button disabled={busy} onClick={() => open('add')}><Plus size={16} />Thêm tài khoản</Button></div>
      {banks.map(b => <article className="wf-row" key={b.id}>
        <div><strong>{b.bank}</strong> {b.preferred && <span className="wf-tag">Mặc định</span>}<p>{b.number} · {b.holder}</p></div>
        <div className="wf-tools">
          {!b.preferred && <button disabled={busy} onClick={() => action.mutate(() => walletApi.prefer(b.id))}>Đặt mặc định</button>}
          <button disabled={busy} onClick={() => open(b)}>Sửa</button>
          <button disabled={busy} onClick={() => window.confirm('Xóa ' + b.number + '? Các lệnh đã tạo giữ nguyên tài khoản nhận.') && action.mutate(() => walletApi.remove(b.id))}>Xóa</button>
        </div>
      </article>)}
    </> : <>
      {tab === 'history' ? <Events rows={events} /> : withdrawals.slice(0, 20).map(o => <article className="wf-row" key={o.id}>
        <OrderInfo order={o} />
        {o.status === 'PENDING' && <div className="wf-tools"><button disabled={busy}
          onClick={() => window.confirm('Hủy yêu cầu WD' + o.id + '?') && action.mutate(() => walletApi.cancel(o.id))}>Hủy yêu cầu</button></div>}
      </article>)}
      <Pager page={page} change={setPage} count={tab === 'history' ? events.length : withdrawals.length} />
    </>}
    {dialog && <Modal open onClose={() => !busy && open(null)} title={dialog === 'withdraw' ? 'Rút tiền mô phỏng' : edit ? 'Sửa tài khoản' : 'Thêm tài khoản mẫu'}>
      {dialog === 'withdraw' ? <WithdrawalForm banks={banks} available={balance.available} busy={busy} submit={action.mutate} />
        : <form className="wf-form" autoComplete="off" onSubmit={e => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          action.mutate(() => walletApi.save({ bank: String(data.get('bank')), number: String(data.get('number')), holder: String(data.get('holder')) }, edit?.id))
        }}>
          <p>Không nhập thông tin ngân hàng thật. Mọi tài khoản đều có tiền tố SIM-.</p>
          <label>Ngân hàng mẫu<select name="bank" defaultValue={edit?.bank}>
            <option>Campus Bank</option><option>Uni Bank</option><option>Green Bank</option>
          </select></label>
          <label>Mã tài khoản mẫu<input name="number" required inputMode="numeric" pattern="[0-9]{4,8}" maxLength={8} placeholder="4–8 chữ số" defaultValue={edit?.number.slice(4)} /></label>
          <label>Tên chủ tài khoản mẫu<input name="holder" required maxLength={80} defaultValue={edit?.holder} placeholder="Ví dụ Minh An" /></label>
          <Button type="submit" loading={busy}>Lưu tài khoản</Button>
        </form>}
    </Modal>}
  </section>
}
