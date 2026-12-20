import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { rewardsApi, states, type Product } from '../api/rewards'
import { AdminGifts } from '../components/AdminGifts'
import { Button, ErrorBox, Skeleton, Tabs } from '../components/ui'
import { errorMessage } from '../lib/errors'

function ProductRow({ product, save, disabled }: { product: Product; save: (p: Product) => void; disabled: boolean }) {
  const [p, set] = useState(product)
  return (
    <form className="reward-row" onSubmit={(e) => { e.preventDefault(); save(p) }}>
      <strong>{p.name}</strong>
      {product.cost > 0 ? <label>Giá điểm <input required type="number" min={1} max={100000} value={p.cost} onChange={(e) => set({ ...p, cost: Number(e.target.value) })} /></label> : <span>Độc quyền</span>}
      {!['OCEAN', 'DAWN', 'PASS'].includes(p.code) && <label>Đối tác tối thiểu <input required type="number" min={1} max={100} value={p.minPartners} onChange={(e) => set({ ...p, minPartners: Number(e.target.value) })} /></label>}
      <label>Số ngày <input required type="number" min={1} max={365} value={p.days} onChange={(e) => set({ ...p, days: Number(e.target.value) })} /></label>
      <label><input type="checkbox" checked={p.enabled} onChange={(e) => set({ ...p, enabled: e.target.checked })} /> Mở cấp</label>
      <Button type="submit" size="sm" disabled={disabled}>Lưu</Button>
    </form>
  )
}

export function AdminRewardsPage() {
  const client = useQueryClient()
  const [week, setWeek] = useState('')
  const [tab, setTab] = useState<'period' | 'catalog' | 'gifts' | 'history'>('period')
  const [page, setPage] = useState(0)
  const preview = useQuery({
    queryKey: ['rewards', 'preview', week], queryFn: () => rewardsApi.preview(week), retry: false,
  })
  const history = useQuery({
    queryKey: ['rewards', 'history', page], queryFn: () => rewardsApi.history(page), enabled: tab === 'history',
  })
  const change = useMutation({
    mutationFn: (fn: () => Promise<void>) => fn(),
    onSuccess: () => { toast.success('Đã cập nhật phần thưởng') },
    onError: (e) => toast.error(errorMessage(e)),
    onSettled: () => client.invalidateQueries({ queryKey: ['rewards'] }),
  })
  const p = preview.data
  return (
    <section className="reward-page">
      <h1>Quản lý phần thưởng</h1>
      <Tabs<'period' | 'catalog' | 'gifts' | 'history'> value={tab} onChange={(next) => { setTab(next); if (next === 'catalog') setWeek('') }} tabs={[
        { value: 'period', label: 'Duyệt theo tuần' }, { value: 'catalog', label: 'Danh mục' }, { value: 'gifts', label: 'Quà tặng' }, { value: 'history', label: 'Lịch sử cấp' },
      ]} />
      {tab === 'period' && <>
        <div className="flex flex-wrap items-center gap-3">
          <label>Thứ Hai đầu tuần <input className="reward-select" type="date" value={week || p?.week || ''} onChange={(e) => setWeek(e.target.value)} /></label>
          <Button variant="secondary" onClick={() => { setWeek(''); if (!week) void preview.refetch() }}>Tuần trước</Button>
          <button className="underline" onClick={() => preview.refetch()}>Tải lại</button>
        </div>
        {p && <>
          <p>{p.hold ?? 'Kiểm tra danh sách bên dưới trước khi cấp thưởng.'} Mở duyệt từ {new Date(p.opens).toLocaleString('vi-VN')}.</p>
          {p.winners.map((w) => (
            <div className="reward-row" key={w.userId + w.product.code}>
              <strong>{w.name} · ID {w.userId}</strong><span>{w.board} · Hạng {w.rank} · {w.score} {w.board === 'ACTIVE' ? 'điểm' : w.board === 'TRADING' ? 'giao dịch' : 'món tặng'}</span>
              <span>{w.partners} đối tác · {w.product.name} × {w.quantity}</span>
            </div>
          ))}
          {!p.approved && <Button disabled={!!p.hold || change.isPending || preview.isFetching} onClick={() => {
            if (window.confirm('Chốt tuần ' + p.week + ' và cấp ' + p.winners.reduce((sum, w) => sum + w.quantity, 0) + ' vật phẩm?')) {
              change.mutate(() => rewardsApi.approve(p))
            }
          }}>Chốt kỳ và cấp thưởng</Button>}
        </>}
      </>}
      {tab === 'gifts' && <AdminGifts />}
      {(tab === 'period' || tab === 'catalog') && preview.isPending && <Skeleton className="h-44" />}
      {(tab === 'period' || tab === 'catalog') && preview.isError && <ErrorBox message={errorMessage(preview.error)} />}
      {tab === 'catalog' && <>
        <p>Thay đổi áp dụng cho lần cấp tiếp theo. Số đối tác khác nhau trong tuần chỉ áp dụng cho thưởng xếp hạng. Người không đủ ngưỡng sẽ không nhận vật phẩm đó. Giá bằng điểm chỉ áp dụng trong cửa hàng.</p>
        {p?.catalog.map((product) => <ProductRow key={JSON.stringify(product)} product={product} disabled={change.isPending} save={(next) => change.mutate(() => rewardsApi.configure(next))} />)}
      </>}
      {tab === 'history' && <>
        {history.isPending && <Skeleton className="h-44" />}
        {history.isError && <ErrorBox message={errorMessage(history.error)} />}
        {history.data?.length === 0 && <p>Chưa có lượt cấp nào ở trang này.</p>}
        {history.data?.map((g) => (
          <div className="reward-row" key={g.id}>
            <strong>{g.owner} · ID {g.userId}</strong><span>{g.name} · {states[g.state]}</span>
            <span>{g.origin} {g.reason}</span>
            {g.revocable && (
              <Button size="sm" variant="secondary" disabled={change.isPending} onClick={() => {
                const reason = window.prompt('Lý do thu hồi ' + g.name + ' của ' + g.owner + '?')?.trim()
                if (reason) change.mutate(() => rewardsApi.revoke(g.id, reason))
              }}>Thu hồi</Button>
            )}
          </div>
        ))}
        <div className="flex gap-4">
          <Button variant="secondary" disabled={!page} onClick={() => setPage(page - 1)}>Trang trước</Button>
          <Button variant="secondary" disabled={history.data?.length !== 50} onClick={() => setPage(page + 1)}>Trang sau</Button>
        </div>
      </>}
    </section>
  )
}
