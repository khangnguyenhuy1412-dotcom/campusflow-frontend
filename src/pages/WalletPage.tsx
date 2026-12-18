import { useQuery } from '@tanstack/react-query'
import { Eye, EyeOff, Landmark } from 'lucide-react'
import { useState } from 'react'
import { walletApi } from '../api/wallet'
import { useAuth } from '../auth/useAuth'
import { Button, ErrorBox, Skeleton } from '../components/ui'
import { Events, Pager } from '../components/WalletUI'
import { money, useWalletAction } from '../hooks/useWalletAction'
import { errorMessage } from '../lib/errors'

export function WalletPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(0)
  const [hidden, setHidden] = useState(false)
  const query = useQuery({ queryKey: ['sim-wallet', user?.id, page], queryFn: () => walletApi.member(page), refetchInterval: 30000 })
  const action = useWalletAction(() => {
    setPage(0)
  })
  if (query.isError && !query.data) return <ErrorBox message={errorMessage(query.error)} />
  if (!query.data) return <Skeleton className="h-72" />
  const { balance, events } = query.data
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
        </div>
      </div>
      <aside className="wf-side"><Landmark size={26} strokeWidth={1.4} />
        <h2>Ví thử nghiệm</h2>
        <p>Chỉ dùng dữ liệu mẫu. Không chuyển tiền thật hoặc quy đổi Campus Points.</p>
        {!balance.funded ? <Button loading={busy} onClick={() => action.mutate(walletApi.demo)}>Nhận 500.000 ₫ mẫu một lần</Button>
          : <strong>Đã nhận tiền mẫu</strong>}
      </aside>
    </div>
    {query.isError && <ErrorBox message={errorMessage(query.error)} />}
    <h2>Biến động</h2>
    <Events rows={events} />
    <Pager page={page} change={setPage} count={events.length} />
  </section>
}
