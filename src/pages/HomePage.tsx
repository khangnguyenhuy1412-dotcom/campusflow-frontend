import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Gift,
  GraduationCap,
  Handshake,
  LayoutGrid,
  PackageOpen,
  PackageSearch,
  Recycle,
  Repeat2,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Users,
  X,
} from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { catalogApi, itemsApi } from '../api/endpoints'
import { assetUrl } from '../api/client'
import type { ItemCondition, ItemSearchParams, ItemSort, ItemSummary, ItemType } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { CategoryIcon } from '../components/CategoryIcon'
import { ItemCard, ItemCardSkeleton, ItemGrid } from '../components/ItemCard'
import { Pagination } from '../components/Pagination'
import { EmptyState, ErrorBox } from '../components/ui'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { CONDITION_LABELS, ITEM_TYPE_LABELS, priceLabel } from '../lib/format'

const PAGE_SIZE = 24

const SORT_LABELS: Record<ItemSort, string> = {
  NEWEST: 'Mới nhất',
  OLDEST: 'Cũ nhất',
  PRICE_ASC: 'Giá thấp → cao',
  PRICE_DESC: 'Giá cao → thấp',
}

const TYPE_TABS: { value: ItemType | undefined; label: string; icon: typeof Tag }[] = [
  { value: undefined, label: 'Tất cả', icon: Tag },
  { value: 'SALE', label: 'Đang bán', icon: Tag },
  { value: 'GIVEAWAY', label: 'Cho tặng', icon: Gift },
  { value: 'EXCHANGE', label: 'Trao đổi', icon: Repeat2 },
]

function pick<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
  return allowed.find((option) => option === value)
}

function positiveNumber(value: string | null): number | undefined {
  const number = Number(value)
  return value && Number.isFinite(number) && number >= 0 ? number : undefined
}

/** The filters live in the URL, so searches can be shared, bookmarked and survive a reload. */
function readParams(params: URLSearchParams): ItemSearchParams {
  return {
    keyword: params.get('keyword')?.trim() || undefined,
    categoryId: positiveNumber(params.get('categoryId')),
    type: pick(params.get('type'), Object.keys(ITEM_TYPE_LABELS) as ItemType[]),
    condition: pick(params.get('condition'), Object.keys(CONDITION_LABELS) as ItemCondition[]),
    minPrice: positiveNumber(params.get('minPrice')),
    maxPrice: positiveNumber(params.get('maxPrice')),
    sort: pick(params.get('sort'), Object.keys(SORT_LABELS) as ItemSort[]),
    sameUniversity: params.get('sameUniversity') === 'true' || undefined,
    page: positiveNumber(params.get('page')) ?? 0,
    size: PAGE_SIZE,
  }
}

const SELECT_CLASS =
  'h-11 cursor-pointer rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink outline-none hover:border-brand-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15'

export function HomePage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  // The backend rejects sameUniversity for accounts whose email domain matches no known university
  const canFilterUniversity = Boolean(user?.university)
  const filters = readParams(params)
  if (!canFilterUniversity) filters.sameUniversity = undefined

  const categories = useQuery({ queryKey: ['categories'], queryFn: catalogApi.categories, staleTime: Infinity })
  const items = useQuery({
    queryKey: ['items', filters],
    queryFn: () => itemsApi.search(filters),
    placeholderData: keepPreviousData,
  })
  // Newest listings regardless of filters: feeds the hero photo stack and the "Tin đăng mới nhất" row
  const showcase = useQuery({
    queryKey: ['items', 'showcase'],
    queryFn: () => itemsApi.search({ size: 12 }),
    staleTime: 5 * 60_000,
  })
  const showcaseItems = showcase.data?.content ?? []

  /** Changing any filter goes back to the first page. */
  function update(key: string, value: string | undefined, resetPage = true) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (resetPage) next.delete('page')
    setParams(next)
  }

  function changePage(page: number) {
    update('page', page > 0 ? String(page) : undefined, false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const hasFilters = [...params.keys()].some((key) => key !== 'page' && key !== 'sort')
  const advancedCount = ['condition', 'minPrice', 'maxPrice', 'sameUniversity'].filter((key) => params.has(key)).length
  const activeCategory = categories.data?.find((category) => category.id === filters.categoryId)

  const landing = !hasFilters && !filters.page
  const latest = showcaseItems.slice(0, 12)

  return (
    <div className="space-y-8">
      {landing && <Hero fresh={showcaseItems} />}

      <section aria-label="Danh mục" className={cn(landing && 'relative z-[1] -mt-14 sm:-mt-16')}>
        <div className="scrollbar-none flex gap-1 overflow-x-auto rounded-2xl border border-line/70 bg-surface p-2 shadow-card">
          <CategoryTile active={!filters.categoryId} onClick={() => update('categoryId', undefined)} label="Tất cả" icon={null} />
          {categories.data?.map((category) => (
            <CategoryTile
              key={category.id}
              active={filters.categoryId === category.id}
              onClick={() => update('categoryId', String(category.id))}
              label={category.name}
              icon={category.iconUrl}
            />
          ))}
        </div>
      </section>

      {landing && latest.length > 0 && <LatestStrip items={latest} />}
      {landing && <ValueStrip />}

      <section id="all-listings" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600" aria-hidden>
              <LayoutGrid size={20} />
            </span>
            <div>
              <h2 className="text-xl font-bold sm:text-2xl">
                {filters.keyword ? (
                  <>
                    Kết quả cho <span className="text-brand-600">“{filters.keyword}”</span>
                  </>
                ) : (
                  (activeCategory?.name ?? 'Tất cả tin đăng')
                )}
              </h2>
              {items.data && <p className="text-sm text-slate-500">{items.data.totalElements} tin đăng</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Sắp xếp"
              value={filters.sort ?? 'NEWEST'}
              onChange={(event) => update('sort', event.target.value === 'NEWEST' ? undefined : event.target.value)}
              className={SELECT_CLASS}
            >
              {Object.entries(SORT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button
              onClick={() => setShowFilters((value) => !value)}
              aria-expanded={showFilters}
              className={cn(
                'flex h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors',
                showFilters || advancedCount ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-line bg-surface text-ink hover:border-brand-300 hover:text-brand-700',
              )}
            >
              <SlidersHorizontal size={16} /> Bộ lọc
              {advancedCount > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-xs font-bold text-white">{advancedCount}</span>}
            </button>
          </div>
        </div>

        <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
          {TYPE_TABS.map(({ value, label, icon: Icon }) => (
            <button
              key={label}
              onClick={() => update('type', value)}
              aria-pressed={filters.type === value}
              className={cn(
                'flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors',
                filters.type === value
                  ? 'border-brand-600 bg-brand-600 text-white shadow-brand'
                  : 'border-line bg-surface text-slate-600 hover:border-brand-300 hover:text-brand-700',
              )}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
          {hasFilters && (
            <button onClick={() => setParams({})} className="flex min-h-10 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-medium text-slate-500 hover:text-rose-600">
              <X size={15} /> Xóa lọc
            </button>
          )}
        </div>

        {showFilters && (
          <div className="grid animate-fade-in gap-3 rounded-2xl border border-line/70 bg-surface p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm">
              <span className="mb-1.5 block text-xs font-medium text-slate-500">Tình trạng</span>
              <select
                value={filters.condition ?? ''}
                onChange={(event) => update('condition', event.target.value || undefined)}
                className={cn(SELECT_CLASS, 'w-full')}
              >
                <option value="">Mọi tình trạng</option>
                {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <PriceInput label="Giá từ (đ)" value={filters.minPrice} onCommit={(value) => update('minPrice', value)} />
            <PriceInput label="Giá đến (đ)" value={filters.maxPrice} onCommit={(value) => update('maxPrice', value)} />
            <div className="text-sm">
              <span className="mb-1.5 block text-xs font-medium text-slate-500">Phạm vi</span>
              {canFilterUniversity ? (
                <label className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3 hover:border-brand-300">
                  <input
                    type="checkbox"
                    checked={Boolean(filters.sameUniversity)}
                    onChange={(event) => update('sameUniversity', event.target.checked ? 'true' : undefined)}
                    className="h-4 w-4 accent-brand-600"
                  />
                  Chỉ trường của tôi
                </label>
              ) : (
                <p className="flex h-10 items-center text-xs text-slate-400">Đăng nhập bằng email trường để lọc theo trường</p>
              )}
            </div>
          </div>
        )}

        {items.isPending ? (
          <ItemGrid>
            {Array.from({ length: 8 }, (_, index) => (
              <ItemCardSkeleton key={index} />
            ))}
          </ItemGrid>
        ) : items.isError ? (
          <ErrorBox message={errorMessage(items.error)} />
        ) : items.data.content.length === 0 ? (
          <EmptyState
            icon={<PackageSearch size={26} />}
            title="Chưa có tin nào phù hợp"
            description="Thử bỏ bớt bộ lọc, hoặc đăng tin tìm đồ để được báo khi có người đăng món bạn cần."
            action={
              <Link to="/wanted" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-brand hover:bg-brand-700">
                Đăng tin tìm đồ
              </Link>
            }
          />
        ) : (
          <>
            <ItemGrid className={cn('transition-opacity', items.isPlaceholderData && 'opacity-60')}>
              {items.data.content.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </ItemGrid>
            <Pagination page={items.data.page} totalPages={items.data.totalPages} onChange={changePage} />
          </>
        )}
      </section>
    </div>
  )
}

const HOT_SEARCHES = ['Laptop', 'Giáo trình', 'Xe đạp', 'Quạt mini']

/**
 * Lavender hero: what CampusFlow is, the search box and today's popular searches on the left;
 * on wide screens a fanned stack of freshly posted listing photos on the right.
 */
function Hero({ fresh }: { fresh: ItemSummary[] }) {
  const { status } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const photos = fresh.filter((item) => item.thumbnailUrl).slice(0, 3)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (query.trim()) navigate(`/?keyword=${encodeURIComponent(query.trim())}`)
  }

  return (
    <section className="hero-wash relative overflow-hidden rounded-[28px] border border-brand-100/70">
      <div className="grid items-center gap-6 px-5 pb-24 pt-8 sm:px-10 sm:pb-28 sm:pt-12 lg:grid-cols-[1.15fr_1fr] lg:px-14">
        <div>
          <h1 className="text-[30px] font-extrabold leading-[1.15] tracking-tight text-ink sm:text-[40px] xl:text-[44px]">
            Chợ sinh viên
            <span className="mt-1 block text-brand-600">Mua bán – Trao đổi –{" "}<span className="whitespace-nowrap">Cho tặng</span></span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Nơi sinh viên mua lại, đổi và cho nhau giáo trình, đồ phòng trọ, thiết bị học tập. Gặp nhau ngay trong trường.
          </p>

          <form onSubmit={submit} role="search" className="mt-7 flex max-w-2xl items-center gap-2 rounded-2xl border border-line/70 bg-surface p-1.5 shadow-card">
            <label htmlFor="hero-search" className="sr-only">
              Tìm kiếm sản phẩm
            </label>
            <Search size={20} className="ml-3 shrink-0 text-slate-400" aria-hidden />
            <input
              id="hero-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm sách, laptop, xe đạp..."
              className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400"
            />
            <button type="submit" className="h-12 shrink-0 rounded-xl bg-brand-600 px-5 text-[15px] font-semibold text-white shadow-brand transition-colors hover:bg-brand-700 sm:px-7">
              Tìm kiếm
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="flex items-center gap-1 font-semibold text-ink">
              <Flame size={17} className="text-orange-500" aria-hidden /> Đang hot:
            </span>
            {HOT_SEARCHES.map((term) => (
              <Link
                key={term}
                to={`/?keyword=${encodeURIComponent(term)}`}
                className="rounded-full border border-line/70 bg-surface px-3.5 py-1.5 text-slate-700 shadow-block-sm transition-colors hover:border-brand-300 hover:text-brand-700"
              >
                {term}
              </Link>
            ))}
          </div>

          {status === 'anonymous' && (
            <p className="mt-5 text-sm text-slate-600">
              Có đồ không dùng nữa?{' '}
              <Link to="/register" className="font-semibold text-brand-700 underline underline-offset-4">
                Đăng ký bằng email trường
              </Link>{' '}
              để đăng bán.
            </p>
          )}
        </div>

        <HeroStack photos={photos} />
      </div>
    </section>
  )
}

/** Three fresh listings fanned out like photos on a desk, with the "for students" tag pinned on top. */
function HeroStack({ photos }: { photos: ItemSummary[] }) {
  const tilts = ['-rotate-6 left-0 top-12', 'rotate-3 left-[29%] top-0 z-[1]', '-rotate-2 right-0 top-20']
  return (
    <div className="relative hidden h-[380px] lg:block" aria-label="Món vừa được đăng">
      {/* Short violet strokes, as in a hand-drawn "sparkle" */}
      <span className="absolute -left-2 top-2 block h-1 w-6 -rotate-45 rounded-full bg-brand-400" aria-hidden />
      <span className="absolute left-5 -top-2 block h-1 w-5 rotate-[70deg] rounded-full bg-brand-400" aria-hidden />
      <span className="absolute bottom-6 right-8 block h-1 w-6 -rotate-45 rounded-full bg-brand-400" aria-hidden />

      {photos.length >= 3 ? (
        photos.map((item, index) => (
          <Link
            key={item.id}
            to={`/items/${item.id}`}
            className={cn('group absolute w-[42%] rounded-3xl bg-surface p-2 shadow-card-hover transition-transform duration-300 hover:z-[2] hover:rotate-0 hover:scale-[1.03]', tilts[index])}
          >
            <img src={assetUrl(item.thumbnailUrl) ?? undefined} alt={item.title} className="aspect-[4/5] w-full rounded-2xl object-cover" />
            <span className="mt-1.5 block truncate px-1 text-sm font-semibold text-ink">{item.title}</span>
            <span className="block px-1 pb-0.5 text-sm font-extrabold text-brand-600">{priceLabel(item.itemType, item.price)}</span>
          </Link>
        ))
      ) : (
        <div className="absolute inset-6 flex items-center justify-center rounded-[32px] bg-brand-100/60 text-brand-600">
          <PackageOpen size={120} strokeWidth={1.25} aria-hidden />
        </div>
      )}

      <div className="absolute -top-4 right-0 z-[3] flex rotate-6 items-center gap-2.5 rounded-2xl bg-surface px-4 py-3 shadow-card-hover">
        <GraduationCap size={30} className="text-brand-600" aria-hidden />
        <span className="leading-tight">
          <span className="block text-xs font-medium text-brand-600">Dành riêng cho</span>
          <span className="block text-lg font-extrabold text-brand-700">Sinh viên</span>
        </span>
      </div>
    </div>
  )
}

/** "Tin đăng mới nhất": a sideways-scrolling row of the newest cards, with arrows on desktop. */
function LatestStrip({ items }: { items: ItemSummary[] }) {
  const rowRef = useRef<HTMLDivElement>(null)
  const scroll = (direction: 1 | -1) => rowRef.current?.scrollBy({ left: direction * rowRef.current.clientWidth * 0.8, behavior: 'smooth' })

  return (
    <section aria-labelledby="latest-heading" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="latest-heading" className="flex items-center gap-2.5 text-xl font-bold sm:text-2xl">
          <Clock size={24} className="text-brand-600" aria-hidden /> Tin đăng mới nhất
        </h2>
        <a href="#all-listings" className="flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700">
          Xem tất cả <ChevronRight size={18} aria-hidden />
        </a>
      </div>
      <div className="relative">
        <div ref={rowRef} className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 pt-1 sm:mx-0 sm:px-0">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} className="w-[200px] shrink-0 snap-start sm:w-[228px]" />
          ))}
        </div>
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label="Xem tin trước"
          className="absolute -left-5 top-[38%] hidden h-11 w-11 items-center justify-center rounded-full border border-line/70 bg-surface text-brand-600 shadow-card-hover transition-colors hover:bg-brand-50 lg:flex"
        >
          <ChevronLeft size={22} />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label="Xem tin tiếp theo"
          className="absolute -right-5 top-[38%] hidden h-11 w-11 items-center justify-center rounded-full border border-line/70 bg-surface text-brand-600 shadow-card-hover transition-colors hover:bg-brand-50 lg:flex"
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </section>
  )
}

const VALUES = [
  { icon: ShieldCheck, title: 'An toàn, minh bạch', text: 'Xác thực bằng email sinh viên' },
  { icon: Handshake, title: 'Giao dịch trực tiếp', text: 'Hẹn gặp, quét mã QR khi bàn giao' },
  { icon: Recycle, title: 'Tái sử dụng', text: 'Tiết kiệm và bảo vệ môi trường' },
  { icon: Users, title: 'Cộng đồng sinh viên', text: 'Cùng trường, cùng chia sẻ' },
]

/** Why trade here, in four short lines. */
function ValueStrip() {
  return (
    <section aria-label="Vì sao chọn CampusFlow" className="grid grid-cols-1 gap-4 rounded-2xl bg-brand-50 px-5 py-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
      {VALUES.map(({ icon: Icon, title, text }) => (
        <div key={title} className="flex items-center gap-3.5">
          <Icon size={34} strokeWidth={1.6} className="shrink-0 text-brand-600" aria-hidden />
          <div>
            <p className="font-semibold text-ink">{title}</p>
            <p className="text-sm text-slate-600">{text}</p>
          </div>
        </div>
      ))}
    </section>
  )
}

/** Category button: an outline icon above its name; the active one sits on a lavender tile. */
function CategoryTile({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: string | null }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex min-h-[88px] w-[112px] shrink-0 grow flex-col items-center justify-start gap-2 rounded-xl px-2 py-3 text-sm transition-colors',
        active ? 'bg-brand-50 font-semibold text-brand-700' : 'font-medium text-slate-700 hover:bg-mist hover:text-ink',
      )}
    >
      {icon === null ? (
        <LayoutGrid size={28} strokeWidth={1.6} className={active ? 'text-brand-600' : ''} aria-hidden />
      ) : (
        <CategoryIcon name={icon} size={28} className={cn('stroke-[1.6]', active && 'text-brand-600')} />
      )}
      <span className="line-clamp-2 text-center leading-tight first-letter:uppercase">{label}</span>
    </button>
  )
}

/** Price box that only updates the search when the user leaves the field or presses Enter. */
function PriceInput({ label, value, onCommit }: { label: string; value?: number; onCommit: (value?: string) => void }) {
  return (
    <label className="text-sm">
      <span className="mb-1.5 block text-xs font-medium text-slate-500">{label}</span>
      <input
        key={value ?? 'empty'}
        type="number"
        min={0}
        step={10000}
        defaultValue={value}
        placeholder="0"
        onBlur={(event) => {
          const next = event.target.value
          if (next !== (value?.toString() ?? '')) onCommit(next || undefined)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
        className="h-11 w-full rounded-xl border border-line bg-surface px-3 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
      />
    </label>
  )
}
