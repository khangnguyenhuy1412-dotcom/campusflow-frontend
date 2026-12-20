import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, Award, Eye, Gift, Megaphone, Sparkles, Trees } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { assetUrl } from '../api/client'
import { usersApi } from '../api/endpoints'
import { kinds, rewardsApi, states, type Grant, type Product } from '../api/rewards'
import { useAuth } from '../auth/useAuth'
import { GiftShop } from '../components/GiftShop'
import { Avatar, Button, EmptyState, ErrorBox, Modal, Skeleton, Tabs } from '../components/ui'
import { FramedAvatar, RewardTitleBadge, ThemeBanner } from '../components/RewardDecor'
import { pickBadges, pickFrame, pickTheme, type BadgeCode, type ThemeCode } from '../lib/rewardDecor'
import { errorMessage } from '../lib/errors'

type Tab = 'READY' | 'OWNED' | 'ACTIVE' | 'SHOP' | 'GIFTS' | 'ALL'
type Choice = { product: Product; key: string } | { grant: Grant }

const EXCLUSIVE_ORDER = ['GOLD', 'SILVER', 'BRONZE', 'RISING', 'FOREST', 'STREAK', 'STAR', 'GREEN', 'LEAF', 'DIAMOND']

function exclusiveRequirement(code: string) {
  switch (code) {
    case 'GOLD': return 'Hạng 1 bảng Thành viên tích cực (tuần)'
    case 'SILVER': return 'Hạng 2 bảng Thành viên tích cực (tuần)'
    case 'BRONZE': return 'Hạng 3 bảng Thành viên tích cực (tuần)'
    case 'RISING': return 'Hạng 4–10 bảng Thành viên tích cực (tuần)'
    case 'FOREST': return 'Hạng 1 bảng Thành viên tích cực (tuần) hoặc dùng Voucher Rừng thông'
    case 'STREAK':
    case 'STAR': return 'Top 10 bảng Thành viên tích cực 3 tuần liên tiếp'
    case 'GREEN':
    case 'LEAF': return 'Hạng 1 bảng Đại sứ cộng đồng (tuần)'
    case 'DIAMOND': return 'Hạng 1 bảng Giao dịch nổi bật (tuần)'
    default: return 'Đạt thứ hạng cao trên bảng xếp hạng tuần'
  }
}

function Preview({ product }: { product: Pick<Product, 'kind' | 'code'> }) {
  const { user } = useAuth()
  const Icon = product.kind === 'PASS' ? Trees : product.code === 'FEATURE' ? Sparkles : product.kind === 'PROMO' ? Megaphone : Award
  if (product.kind === 'FRAME') {
    return (
      <div className="reward-art">
        <FramedAvatar name={user?.fullName ?? ''} url={user?.avatarUrl ?? null} size={66} frame={product.code} />
      </div>
    )
  }
  if (product.kind === 'THEME' && (product.code === 'FOREST' || product.code === 'DAWN')) {
    return (
      <div className="reward-art">
        <ThemeBanner theme={product.code as ThemeCode} />
        <Avatar name={user?.fullName ?? ''} url={user?.avatarUrl ?? null} size={56} className="relative z-10 ring-2 ring-white/90" />
      </div>
    )
  }
  if (product.kind === 'BADGE' && (product.code === 'LEAF' || product.code === 'STAR')) {
    return (
      <div className="reward-art px-3">
        <RewardTitleBadge code={product.code as BadgeCode} />
      </div>
    )
  }
  return (
    <div className="reward-art" aria-hidden="true">
      <div className="reward-ticket" data-code={product.code}>
        <Icon size={30} strokeWidth={1.35} />
        <span>{product.kind === 'PASS' ? 'Rừng thông' : product.code === 'FEATURE' ? '48 giờ' : '24 giờ'}</span>
      </div>
    </div>
  )
}

type Decoration = Pick<Product, 'code' | 'name' | 'kind'>
const slots = [
  { kind: 'FRAME', label: 'Khung ảnh', empty: 'Không dùng khung' },
  { kind: 'THEME', label: 'Ảnh bìa', empty: 'Bìa hồ sơ' },
  { kind: 'BADGE', label: 'Huy hiệu', empty: 'Không dùng huy hiệu' },
] as const

function canPreview(product: Decoration) {
  return slots.some(slot => slot.kind === product.kind)
}

/** Selections here are local. Changing the public profile still requires an explicit inventory action. */
function OutfitPreview({ initial, catalog, grants, close }: {
  initial: Decoration | null; catalog: Product[]; grants: Grant[]; close: () => void
}) {
  const { user } = useAuth()
  const profile = useQuery({
    queryKey: ['profile', user?.id], queryFn: () => usersApi.profile(user!.id), enabled: !!user,
  })
  const photo = assetUrl(profile.data?.coverUrl)
  const owned = grants.filter(g => g.state === 'OWNED')
  const available = Array.from(new Map([...catalog, ...owned, ...(initial ? [initial] : [])].map(p => [p.code, p])).values())
  const ownedCodes = new Set(owned.map(g => g.code))
  const groups = [
    { label: 'Trong kho', items: available.filter(p => ownedCodes.has(p.code)) },
    { label: 'Chưa sở hữu', items: available.filter(p => !ownedCodes.has(p.code)) },
  ]
  const worn = owned.filter(g => g.equipped)
  const [draft, setDraft] = useState(() => Object.fromEntries(
    [...worn, ...(initial ? [initial] : [])].map(p => [p.kind, p.code]),
  ))
  const codes = Object.values(draft)
  const theme = pickTheme(codes)
  const frame = pickFrame(codes)
  const title = pickBadges(codes)[0]
  return (
    <Modal open size="lg" title="Thử trên hồ sơ" onClose={close}>
      <div className="outfit-preview">
        <div className="profile-cover relative overflow-hidden">
          {theme ? <ThemeBanner theme={theme} /> : photo && <img alt="" src={photo} className="size-full object-cover" />}
        </div>
        <div className="outfit-identity">
          <FramedAvatar name={user?.fullName ?? ''} url={user?.avatarUrl ?? null} size={84} frame={frame} />
          <div><h3>{user?.fullName}</h3>{title && <RewardTitleBadge code={title} />}</div>
        </div>
      </div>
      <div className="outfit-options">
        {slots.map(({ kind, label, empty }) => (
          <label key={kind}>{label}
            <select className="reward-select" value={draft[kind] ?? ''}
              onChange={event => setDraft({ ...draft, [kind]: event.target.value })}>
              <option value="">{kind === 'THEME' && profile.data ? (photo ? 'Ảnh cá nhân' : 'Bìa mặc định') : empty}</option>
              {groups.map(group => {
                const options = group.items.filter(p => p.kind === kind)
                return options.length > 0 && (
                  <optgroup key={group.label} label={group.label}>
                    {options.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
                  </optgroup>
                )
              })}
            </select>
          </label>
        ))}
      </div>
      <div className="outfit-foot">
        <p>Chỉ bạn thấy bản thử này. Để hiển thị công khai, hãy trang bị từng món trong kho.</p>
        <Button variant="secondary" onClick={close}>Xong</Button>
      </div>
    </Modal>
  )
}

function describe(code: string) {
  if (code === 'BUMP') return 'Giới thiệu một tin đang mở trong 24 giờ trên trang chủ.'
  if (code === 'FEATURE') return 'Làm nổi bật một tin trong khu vực giới thiệu trên trang chủ trong 48 giờ.'
  if (code === 'PASS') return 'Dùng một lần để nhận chủ đề Rừng thông.'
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
  const [params, setParams] = useSearchParams()
  const requested = params.get('tab')?.toUpperCase()
  const tab: Tab = requested === 'OWNED' || requested === 'ACTIVE' || requested === 'SHOP' || requested === 'GIFTS' || requested === 'ALL' ? requested : 'READY'
  function setTab(next: Tab) {
    setParams(next === 'READY' ? {} : { tab: next.toLowerCase() }, { replace: true })
  }
  const [preview, setPreview] = useState<{ product: Decoration | null } | null>(null)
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
  const hasForest = grants.some(g => g.code === 'FOREST' && (g.state === 'OWNED' || g.state === 'READY'))
  const voucherNote = hasForest
    ? 'Bạn đã có Rừng thông hoặc đang chờ nhận. Chưa thể dùng thêm voucher.'
    : 'Voucher có hạn riêng. Chủ đề Rừng thông bắt đầu tính hạn khi bạn dùng voucher.'
  const shop = catalog.filter((p) => p.cost > 0)
  const exclusive = catalog
    .filter((p) => p.cost === 0)
    .sort((a, b) => {
      const ia = EXCLUSIVE_ORDER.indexOf(a.code)
      const ib = EXCLUSIVE_ORDER.indexOf(b.code)
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
    })
  const visible = grants.filter((g) => tab === 'ALL' || (tab === 'ACTIVE' ? g.equipped : g.state === tab))
  const selected = choice && ('product' in choice ? choice.product : choice.grant)
  const promo = choice && 'grant' in choice && choice.grant.kind === 'PROMO'
  function tryButton(product: Decoration) {
    return canPreview(product) && (
      <button className="try-reward" aria-label={'Thử ' + product.name} onClick={() => setPreview({ product })}>
        <Eye size={16} /> Thử
      </button>
    )
  }
  async function toggleEquipment(g: Grant) {
    await rewardsApi.use(g.id, g.equipped ? 'REMOVE' : 'EQUIP')
    if (g.kind === 'FRAME') {
      await Promise.all(['leaderboard', 'weekly-highlights'].map(key => client.invalidateQueries({ queryKey: [key] })))
    }
  }
  function action(g: Grant) {
    if (g.state === 'READY') return <Button disabled={change.isPending} onClick={() => change.mutate(() => rewardsApi.use(g.id, 'CLAIM'))}>Nhận thưởng</Button>
    if (g.state !== 'OWNED') return null
    if (g.kind === 'PROMO' || g.kind === 'PASS') {
      return <Button disabled={change.isPending} onClick={() => { setChoice({ grant: g }); setItem(0) }}>Sử dụng</Button>
    }
    return (
      <Button disabled={change.isPending} variant={g.equipped ? 'secondary' : 'primary'} onClick={() => change.mutate(() => toggleEquipment(g))}>
        {g.equipped ? 'Tháo' : 'Trang bị'}
      </Button>
    )
  }
  return (
    <div className="reward-page member-rewards">
      <header className="reward-hero">
        <div><h1>Phần thưởng <em>của tôi</em></h1><Link to="/leaderboard">Bảng xếp hạng <ArrowUpRight size={16} /></Link></div>
        <div><strong>{Math.max(balance, 0).toLocaleString('vi-VN')}</strong> Campus Points
          <p>{pending} điểm đang chờ · Đã dùng {spent} điểm</p>
          {balance < 0 && <p>Cần bù {-balance} điểm sau điều chỉnh.</p>}
        </div>
      </header>
      <details><summary>Cách tích điểm và nhận thưởng</summary>
        <p>Campus Points (tách riêng với điểm xếp hạng): mỗi giao dịch đủ điều kiện cộng 5 điểm; tặng đồ thêm 2, tặng giáo trình thêm 3; thanh toán qua CampusFlow thêm 15. Mỗi tuần chỉ tính tối đa 2 giao dịch với cùng một người. Điểm khả dụng sau 72 giờ và có thể được tính lại khi giao dịch bị loại.</p>
        <p>Thưởng tuần cần được quản trị viên duyệt. Nhận trong 7 ngày kể từ khi cấp. Thời hạn sử dụng bắt đầu từ lúc nhận. Điểm đổi được vật phẩm trong cửa hàng hoặc quà tặng do ban quản trị trao (cần duyệt).</p>
      </details>
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[
        { value: 'READY', label: 'Chờ nhận (' + ready + ')' }, { value: 'OWNED', label: 'Kho vật phẩm' },
        { value: 'ACTIVE', label: 'Đang trang bị' }, { value: 'SHOP', label: 'Cửa hàng' }, { value: 'GIFTS', label: 'Quà tặng' }, { value: 'ALL', label: 'Lịch sử' },
      ]} />
      {(tab === 'OWNED' || tab === 'ACTIVE' || tab === 'SHOP') && (
        <div className="collection-head">
          <div>
            <h2>{tab === 'SHOP' ? 'Đổi điểm lấy quà' : tab === 'ACTIVE' ? 'Trên hồ sơ của bạn' : 'Bộ sưu tập của bạn'}</h2>
            {tab === 'SHOP' ? <p>Thử khung và bìa trước khi đổi Campus Points.</p> :
              <Link to={'/users/' + user?.id}>Xem hồ sơ <ArrowUpRight size={15} /></Link>}
          </div>
          <Button variant="secondary" onClick={() => setPreview({ product: null })}><Eye size={17} /> Thử phối</Button>
        </div>
      )}
      {tab === 'GIFTS' ? (
        <GiftShop balance={balance} />
      ) : tab === 'SHOP' ? (
        <>
          <div className="reward-grid">
            {shop.map(p => (
              <article key={p.code}>
                <Preview product={p} />
                <small>{kinds[p.kind]} · {p.days} ngày</small>
                <h3>{p.name}</h3>
                {!canPreview(p) && <p>{describe(p.code)}</p>}
                {p.kind === 'PASS' && hasForest && <p>{voucherNote}</p>}
                <div className="reward-actions">
                  {tryButton(p)}
                  <Button disabled={balance < p.cost || change.isPending} onClick={() => setChoice({ product: p, key: crypto.randomUUID() })}>
                    Đổi với {p.cost} điểm
                  </Button>
                </div>
              </article>
            ))}
            {!shop.length && <p>Cửa hàng tạm hết vật phẩm.</p>}
          </div>
          {exclusive.length > 0 && (
            <section className="honor-collection" aria-labelledby="exclusive-rewards-heading">
              <div className="collection-head">
                <div>
                  <h2 id="exclusive-rewards-heading">Bộ sưu tập danh dự tuần</h2>
                  <p>Xét hạng toàn hệ thống sau khi quản trị viên chốt tuần.</p>
                </div>
                <Link to="/leaderboard">Xem bảng xếp hạng <ArrowUpRight size={15} /></Link>
              </div>
              <div className="reward-grid">
                {exclusive.map(p => (
                  <article key={p.code}>
                    <Preview product={p} />
                    <small>{kinds[p.kind]} · {p.days} ngày</small>
                    <h3>{p.name}</h3>
                    <p>{exclusiveRequirement(p.code)}
                      {p.minPartners > 1 ? ' (tối thiểu ' + p.minPartners + ' đối tác khác nhau)' : ''}
                    </p>
                    <div className="reward-actions">
                      <span>{grants.some(g => g.code === p.code && g.state === 'OWNED') ? 'Đã sở hữu'
                        : grants.some(g => g.code === p.code && g.state === 'READY') ? 'Chờ nhận' : 'Chưa sở hữu'}</span>
                      {tryButton(p)}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      ) : visible.length ? (
        <div className="reward-grid">
          {visible.map(g => (
            <article key={g.id} data-equipped={g.equipped}>
              <Preview product={g} />
              <small>{kinds[g.kind]} · {g.equipped ? 'Đang trang bị' : states[g.state]}</small>
              <h3>{g.name}</h3><p>{g.origin}{g.cost > 0 && ' · ' + g.cost + ' điểm'}</p>
              {g.kind === 'THEME' && g.equipped && tab !== 'ALL' && <p>Tháo để hiện lại ảnh cá nhân hoặc bìa mặc định.</p>}
              {g.kind === 'PASS' && g.state === 'OWNED' && hasForest && <p>{voucherNote}</p>}
              <p>{g.reason || (g.state !== 'USED' && (g.state === 'READY' ? 'Nhận trước ' : 'Hạn dùng ') + new Date(g.expires).toLocaleString('vi-VN'))}</p>
              {tab !== 'ALL' && <div className="reward-actions">{tryButton(g)}{action(g)}</div>}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Gift size={28} />} title={tab === 'READY' ? 'Bạn đã nhận hết phần thưởng hiện có' : 'Chưa có vật phẩm tại đây'}
          action={<Button variant="secondary" onClick={() => setTab('SHOP')}>Khám phá cửa hàng</Button>} />
      )}
      {preview && <OutfitPreview initial={preview.product} grants={grants} catalog={catalog} close={() => setPreview(null)} />}
      <Modal open={!!choice} onClose={() => !change.isPending && setChoice(null)} title={selected?.name ?? ''}>
        {choice && selected && <div className="space-y-4">
          <Preview product={selected} /><p>{describe(selected.code)}</p>
          {selected.kind === 'PASS' && <p>{voucherNote}</p>}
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
