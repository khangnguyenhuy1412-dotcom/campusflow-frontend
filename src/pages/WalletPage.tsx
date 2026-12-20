import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, Eye, EyeOff, Landmark } from 'lucide-react'
import { useState } from 'react'
import { walletApi, type MemberWallet } from '../api/wallet'
import { useAuth } from '../auth/useAuth'
import { PayoutAccountForm } from '../components/PayoutAccountForm'
import { Button, ErrorBox, Modal, Skeleton, Tabs } from '../components/ui'
import { Events, OrderInfo, Pager } from '../components/WalletUI'
import { money, useWalletAction } from '../hooks/useWalletAction'
import { errorMessage } from '../lib/errors'

type Tab = 'orders' | 'history'
type Dialog = 'bank' | 'withdraw'

function WithdrawalForm({ wallet, busy, submit }: {
  wallet: MemberWallet; busy: boolean; submit: (job: () => Promise<unknown>) => void
}) {
  const { balance, payoutAccount: bank, minWithdrawal: min } = wallet
  const max = Math.min(balance.available, wallet.maxWithdrawal)
  const [amount, setAmount] = useState('')
  // One key per amount: a double click or a retry after a lost answer never creates a second withdrawal
  const [key, setKey] = useState(() => crypto.randomUUID())
  const [confirm, setConfirm] = useState(false)
  const value = Number(amount)
  const valid = bank && /^[1-9][0-9]{0,15}$/.test(amount) && value >= min && value <= max
  function change(next: string) {
    setAmount(next.replace(/\D/g, ''))
    setKey(crypto.randomUUID())
  }
  return <form className="wf-form" onSubmit={e => {
    e.preventDefault()
    if (!valid || busy) return
    if (!confirm) { setConfirm(true); return }
    submit(() => walletApi.withdraw(value, key))
  }}>
    <label>Tài khoản nhận
      <input readOnly value={bank ? `${bank.bankName} · ${bank.accountNumber} · ${bank.accountHolder}` : ''} />
    </label>
    <label>Số tiền rút (VNĐ)
      <input required inputMode="numeric" maxLength={16} disabled={confirm || busy} value={amount}
        onChange={e => change(e.target.value)} placeholder="Nhập số tiền nguyên" />
    </label>
    {!confirm && <div className="wf-tools">Có thể rút {money(max)}
      <button type="button" onClick={() => change(String(max))}>Rút tất cả</button></div>}
    {amount && !valid && <p role="alert">Mỗi lần rút từ {money(min)} đến {money(max)}.</p>}
    {valid && <div className="wf-note">
      <strong>{bank.accountHolder} · {bank.accountNumber}</strong>
      <p>Phí 0 ₫ · Còn lại {money(balance.available - value)}</p>
      {confirm && <p>Tiền được giữ ngay. Bạn có thể hủy cho đến khi admin bắt đầu chuyển khoản.</p>}
    </div>}
    <Button type="submit" loading={busy} disabled={!valid}>{confirm ? 'Xác nhận rút ' + money(value) : 'Kiểm tra yêu cầu'}</Button>
    {confirm && <button type="button" disabled={busy} onClick={() => setConfirm(false)}>Sửa yêu cầu</button>}
  </form>
}

/** /me/wallet: sale money and refunds land here; a withdrawal asks an admin to transfer it to the user's bank. */
export function WalletPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(0)
  const [tab, setTab] = useState<Tab>('orders')
  const [hidden, setHidden] = useState(false)
  const [dialog, open] = useState<Dialog | null>(null)
  const query = useQuery({ queryKey: ['wallet', user?.id, page], queryFn: () => walletApi.member(page), refetchInterval: 30000 })
  const action = useWalletAction(() => {
    if (dialog === 'withdraw') setTab('orders')
    open(null)
    setPage(0)
  })
  if (query.isError && !query.data) return <ErrorBox message={errorMessage(query.error)} />
  if (!query.data) return <Skeleton className="h-72" />
  const wallet = query.data
  const { balance, payoutAccount: bank, withdrawals, entries, withdrawBlockedReason } = wallet
  const busy = action.isPending
  const format = (n: number) => hidden ? '••••••' : money(n)
  const canWithdraw = Boolean(bank) && !withdrawBlockedReason && balance.available >= wallet.minWithdrawal
  return <section className="wf wf-member">
    <header className="wf-head"><div><span>CampusFlow</span><h1>Ví của tôi</h1></div>
      <button onClick={() => query.refetch()}>Làm mới ↻</button></header>
    <div className="wf-hero">
      <div className="wf-card">
        <button className="flex items-center gap-3" onClick={() => setHidden(!hidden)}>
          Số dư khả dụng {hidden ? <Eye size={18} aria-label="Hiện số dư" /> : <EyeOff size={18} aria-label="Ẩn số dư" />}
        </button>
        <div className="wf-value">{format(balance.available)}</div>
        <div className="wf-bottom"><span>Chờ rút · {format(balance.held)}</span>
          <button disabled={busy || (bank ? !canWithdraw : false)} onClick={() => open(bank ? 'withdraw' : 'bank')}>
            {bank ? 'Rút tiền' : 'Thêm ngân hàng'} <ArrowUpRight size={17} /></button></div>
      </div>
      <aside className="wf-side"><Landmark size={26} strokeWidth={1.4} />
        <h2>{bank?.bankName ?? 'Chưa có tài khoản nhận'}</h2>
        {bank && <strong>{bank.accountNumber} · {bank.accountHolder}</strong>}
        <p>Tiền rút được admin chuyển khoản vào tài khoản này, luôn đứng tên chính bạn.</p>
        <button onClick={() => open('bank')}>{bank ? 'Đổi tài khoản →' : 'Thêm tài khoản →'}</button>
      </aside>
    </div>
    {query.isError && <ErrorBox message={errorMessage(query.error)} />}
    <div className="wf-note grid gap-4 sm:grid-cols-2">
      <div>Tiền bán chờ giao dịch kết thúc<strong className="block">{format(wallet.incoming)}</strong></div>
      <div>Đang chờ admin chuyển<strong className="block">{format(balance.held)}</strong></div>
      <p className="sm:col-span-2">Tiền bán vào ví khi người mua xác nhận đã nhận đồ và không còn vấn đề đang mở. Tiền hoàn cho người mua cũng vào ví. Mỗi lần rút từ {money(wallet.minWithdrawal)} đến {money(wallet.maxWithdrawal)}.</p>
      {withdrawBlockedReason && <p role="alert" className="text-amber-800 sm:col-span-2">{withdrawBlockedReason}</p>}
    </div>
    <Tabs<Tab> value={tab} onChange={v => { setTab(v); setPage(0) }} tabs={[
      { value: 'orders', label: 'Lệnh rút' }, { value: 'history', label: 'Biến động số dư' },
    ]} />
    {tab === 'history' ? <Events rows={entries} /> : withdrawals.map(o => <article className="wf-row" key={o.id}>
      <OrderInfo order={o} />
      {o.status === 'PENDING' && <div className="wf-tools"><button disabled={busy}
        onClick={() => window.confirm('Hủy lệnh rút WD' + o.id + '? Tiền sẽ trở lại số dư khả dụng.') && action.mutate(() => walletApi.cancel(o.id))}>Hủy lệnh</button></div>}
    </article>)}
    <Pager page={page} change={setPage} count={tab === 'history' ? entries.length : withdrawals.length} />
    {dialog && <Modal open onClose={() => !busy && open(null)} title={dialog === 'withdraw' ? 'Rút tiền về ngân hàng' : 'Tài khoản nhận tiền'}>
      {dialog === 'withdraw' ? <WithdrawalForm wallet={wallet} busy={busy} submit={action.mutate} />
        : <PayoutAccountForm current={bank} onSaved={() => { open(null); void query.refetch() }} onCancel={() => open(null)} />}
    </Modal>}
  </section>
}
