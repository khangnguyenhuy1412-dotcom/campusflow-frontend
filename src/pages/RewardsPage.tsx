import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, Award, Gift, Megaphone, Ticket } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { usersApi } from '../api/endpoints'
import { kinds, rewardsApi, states, type Grant, type Product } from '../api/rewards'
import { useAuth } from '../auth/useAuth'
import { Avatar, Button, EmptyState, ErrorBox, Modal, Skeleton, Tabs } from '../components/ui'
import { errorMessage } from '../lib/errors'

type Tab = 'READY' | 'OWNED' | 'ACTIVE' | 'SHOP' | 'ALL'
type Choice = { product: Product; key: string } | { grant: Grant }

function Preview({ product }: { product: Pick<Product, 'kind' | 'code'> }) {
  const { user } = useAuth()
  const Icon = product.kind === 'PROMO' ? Megaphone : product.kind === 'PASS' ? Ticket : Award
  return (
    <div className="reward-art" data-rewards={product.code}>
      {product.kind === 'FRAME' || product.kind === 'THEME'
        ? <Avatar name={user?.fullName ?? ''} url={user?.avatarUrl ?? null} size={62} className="reward-portrait" />
        : <Icon size={46} strokeWidth={1.2} />}
    </div>
  )
}

function describe(code: string) {
  if (code === 'BUMP') return 'Giới thiệu một tin đang mở trong 24 giờ trên trang chủ.'
  if (code === 'FEATURE') return 'Làm nổi bật một tin trong khu vực giới thiệu trên trang chủ trong 48 giờ.'
  if (code === 'PASS') return 'Đổi một lần lấy chủ đề Rừng thông. Không có giá trị tiền mặt.'
  return 'Trang bị trên hồ sơ cá nhân. Có thể tháo và thay đổi khi còn hạn.'
}

function ItemPicker({ onPick }: { onPick: (id: number) => void }) {
  const { user } = useAuth()
  const items = useInfiniteQuery({
    queryKey: ['reward-items', user?.id], queryFn: ({ pageParam }) => usersApi.myItems('AVAILABLE', pageParam),
    initialPageParam: 0, getNextPageParam: (last) => last.last ? undefined : last.page + 1,
  })
  if (items.isPending) return <Skeleton className="h-16" />
  if (items.isError) return <ErrorBox message={errorMessage(items.error)} />
  const rows = items.data.pages.flatMap((page) => page.content)
  if (!rows.length) return <p>Bạn chưa có tin đang mở.</p>
  return (
    <>
      <select className="reward-select w-full" aria-label="Tin muốn giới thiệu" onChange={(e) => onPick(Number(e.target.value))}>
        <option value="">Chọn tin đang mở</option>
        {rows.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
      {items.hasNextPage && <button className="underline" onClick={() => items.fetchNextPage()}>Tải thêm tin</button>}
    </>
  )
}

export function RewardsPage() {
  const { user } = useAuth()
  const client = useQueryClient()
  const [tab, setTab] = useState<Tab>('READY')
  const [choice, setChoice] = useState<Choice | null>(null)
  const [item, setItem] = useState(0)
  const query = useQuery({ queryKey: ['rewards', 'wallet', user?.id], queryFn: rewardsApi.wallet })
  const change = useMutation({
    mutationFn: (run: () => Promise<void>) => run(),
    onSuccess: () => {
      if (choice && 'product' in choice) setTab('OWNED')
      setChoice(null)
      toast.success('Đã cập nhật kho phần thưởng')
    },
    onError: (e) => toast.error(errorMessage(e)),
    onSettled: () => client.invalidateQueries({ queryKey: ['rewards'] }),
  })
  if (query.isPending) return <Skeleton className="h-72" />
  if (query.isError) return <ErrorBox message={errorMessage(query.error)} />
  const { earned, pending, spent, grants, catalog } = query.data
  const balance = earned - spent
  const ready = grants.filter((g) => g.state === 'READY').length
  const visible = grants.filter((g) => tab === 'ALL' || (tab === 'ACTIVE' ? g.equipped : g.state === tab))
  const selected = choice && ('product' in choice ? choice.product : choice.grant)
  const promo = choice && 'grant' in choice && choice.grant.kind === 'PROMO'
  function action(g: Grant) {
    if (g.state === 'READY') return <Button disabled={change.isPending} onClick={() => change.mutate(() => rewardsApi.use(g.id, 'CLAIM'))}>Nhận thưởng</Button>
    if (g.state !== 'OWNED') return null
    if (g.kind === 'PROMO' || g.kind === 'PASS') {
      return <Button disabled={change.isPending} onClick={() => { setChoice({ grant: g }); setItem(0) }}>Sử dụng</Button>
    }
    return <Button disabled={change.isPending} onClick={() => change.mutate(() => rewardsApi.use(g.id, g.equipped ? 'REMOVE' : 'EQUIP'))}>{g.equipped ? 'Tháo' : 'Trang bị'}</Button>
  }
  return (
    <div className="reward-page">
      <header className="reward-hero">
        <div><h1>Phần thưởng <em>của tôi</em></h1><Link to="/leaderboard">Bảng xếp hạng <ArrowUpRight size={16} /></Link></div>
        <div><strong>{Math.max(balance, 0).toLocaleString('vi-VN')}</strong> Campus Points
          <p>{pending} điểm đang chờ · Đã dùng {spent} điểm</p>
          {balance < 0 && <p>Cần bù {-balance} điểm sau điều chỉnh.</p>}
        </div>
      </header>
      <details><summary>Cách tích điểm và nhận thưởng</summary>
        <p>Campus Points (tách riêng với điểm xếp hạng): mỗi giao dịch đủ điều kiện cộng 10 điểm; tặng đồ thêm 15, tặng giáo trình thêm 20, thanh toán đã giải ngân thêm 20. Điểm khả dụng sau 72 giờ và có thể được tính lại khi giao dịch bị loại.</p>
        <p>Thưởng tuần cần được quản trị viên duyệt. Nhận trong 7 ngày kể từ khi cấp. Thời hạn sử dụng bắt đầu từ lúc nhận. Điểm chỉ dùng trong CampusFlow.</p>
      </details>
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[
        { value: 'READY', label: 'Chờ nhận (' + ready + ')' }, { value: 'OWNED', label: 'Kho vật phẩm' },
        { value: 'ACTIVE', label: 'Đang trang bị' }, { value: 'SHOP', label: 'Cửa hàng' }, { value: 'ALL', label: 'Lịch sử' },
      ]} />
      {tab === 'SHOP' ? (
        <div className="reward-grid">
          {catalog.filter((p) => p.cost > 0).map((p) => (
            <article key={p.code}>
              <Preview product={p} /><small>{kinds[p.kind]} · {p.days} ngày</small>
              <h2>{p.name}</h2><p>{describe(p.code)}</p>
              <Button disabled={balance < p.cost || change.isPending} onClick={() => setChoice({ product: p, key: crypto.randomUUID() })}>
                Đổi với {p.cost} điểm
              </Button>
            </article>
          ))}
          {!catalog.some((p) => p.cost > 0) && <p>Cửa hàng tạm hết vật phẩm.</p>}
        </div>
      ) : visible.length ? (
        <div className="reward-grid">
          {visible.map((g) => (
            <article key={g.id}>
              <Preview product={g} /><small>{kinds[g.kind]} · {g.equipped ? 'Đang trang bị' : states[g.state]}</small>
              <h2>{g.name}</h2><p>{g.origin}{g.cost > 0 && ' · ' + g.cost + ' điểm'}</p>
              <p>{g.reason || (g.state !== 'USED' && (g.state === 'READY' ? 'Nhận trước ' : 'Hạn dùng ') + new Date(g.expires).toLocaleString('vi-VN'))}</p>
              {tab !== 'ALL' && action(g)}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Gift size={28} />} title={tab === 'READY' ? 'Bạn đã nhận hết phần thưởng hiện có' : 'Chưa có vật phẩm tại đây'}
          action={<Button variant="secondary" onClick={() => setTab('SHOP')}>Khám phá cửa hàng</Button>} />
      )}
      <Modal open={!!choice} onClose={() => !change.isPending && setChoice(null)} title={selected?.name ?? ''}>
        {choice && selected && <div className="space-y-4">
          <Preview product={selected} /><p>{describe(selected.code)}</p>
          {promo && <ItemPicker onPick={setItem} />}
          <Button disabled={change.isPending || (!!promo && !item)} onClick={() => change.mutate(() => 'product' in choice
            ? rewardsApi.redeem(choice.product, choice.key) : rewardsApi.use(choice.grant.id, 'USE', item || undefined))}>
            {'product' in choice ? 'Xác nhận đổi ' + selected.cost + ' điểm' : 'Xác nhận sử dụng'}
          </Button>
        </div>}
      </Modal>
    </div>
  )
}
