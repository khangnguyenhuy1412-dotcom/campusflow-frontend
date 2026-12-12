import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Gift, LayoutGrid, PackageSearch, Repeat2, Search, SlidersHorizontal, Tag, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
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
  'h-11 cursor-pointer rounded-[10px] border border-slate-300 bg-surface px-3 text-sm font-medium text-ink outline-none focus:border-ink focus:ring-2 focus:ring-ink/10'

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
  // Newest listings regardless of filters: feeds the hero photo wall and one cover photo per category
  const showcase = useQuery({
    queryKey: ['items', 'showcase'],
    queryFn: () => itemsApi.search({ size: 60 }),
    staleTime: 5 * 60_000,
  })
  const showcaseItems = showcase.data?.content ?? []
  const coverByCategory = new Map<number, string>()
  for (const item of showcaseItems) {
    if (item.thumbnailUrl && !coverByCategory.has(item.category.id)) coverByCategory.set(item.category.id, item.thumbnailUrl)
  }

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

  return (
    <div className="space-y-6">
      {!hasFilters && !filters.page && <Hero fresh={showcaseItems} />}

      <section aria-label="Danh mục">
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <CategoryTile active={!filters.categoryId} onClick={() => update('categoryId', undefined)} label="Tất cả" icon={null} />
          {categories.data?.map((category) => (
            <CategoryTile
              key={category.id}
              active={filters.categoryId === category.id}
              onClick={() => update('categoryId', String(category.id))}
              label={category.name}
              icon={category.iconUrl}
              photo={coverByCategory.get(category.id)}
            />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">
              {filters.keyword ? (
                <>
                  Kết quả cho <span className="text-gradient">“{filters.keyword}”</span>
                </>
              ) : (
                (activeCategory?.name ?? 'Tin mới đăng')
              )}
            </h2>
            {items.data && <p className="text-sm text-slate-500">{items.data.totalElements} tin đăng</p>}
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
              className={cn(
                'flex h-11 items-center gap-2 rounded-[10px] border px-3.5 text-sm font-semibold transition-colors',
                showFilters || advancedCount ? 'border-ink bg-ink text-canvas' : 'border-slate-300 bg-surface text-ink hover:border-ink',
              )}
            >
              <SlidersHorizontal size={16} /> Bộ lọc
              {advancedCount > 0 && <span className="rounded-full bg-surface px-1.5 text-xs font-bold text-ink">{advancedCount}</span>}
            </button>
          </div>
        </div>

        <div className="scrollbar-none flex gap-5 overflow-x-auto border-b border-line">
          {TYPE_TABS.map(({ value, label, icon: Icon }) => (
            <button
              key={label}
              onClick={() => update('type', value)}
              className={cn(
                'flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-1 text-sm font-semibold transition-colors',
                filters.type === value ? 'border-ink text-ink' : 'border-transparent text-slate-500 hover:text-ink',
              )}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
          {hasFilters && (
            <button onClick={() => setParams({})} className="flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-sm text-slate-500 hover:text-rose-600">
              <X size={15} /> Xóa lọc
            </button>
          )}
        </div>

        {showFilters && (
          <div className="grid animate-fade-in gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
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
                <label className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3">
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
              <Link to="/wanted" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500">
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

/**
 * Opens with what people come to do: search. The right side is a wall of real, freshly posted
 * listing photos, so the first thing a visitor sees is the stuff for sale, not decoration.
 */
function Hero({ fresh }: { fresh: ItemSummary[] }) {
  const { status } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const suggestions = ['Giáo trình Giải tích', 'Máy tính Casio', 'Quạt mini', 'Nồi cơm điện', 'Xe đạp']
  const photos = fresh.filter((item) => item.thumbnailUrl).slice(0, 6)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (query.trim()) navigate(`/?keyword=${encodeURIComponent(query.trim())}`)
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="grid lg:grid-cols-[1.1fr_1fr]">
        <div className="px-5 py-6 sm:px-10 sm:py-12">
          <h1 className="max-w-[18ch] text-3xl font-extrabold leading-[1.05] sm:text-6xl">Đồ cũ của sinh viên, cho sinh viên cùng trường.</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
            Giáo trình, đồ phòng trọ, máy tính, xe đạp. Mua lại giá rẻ, đổi đồ hoặc nhận đồ cho tặng, gặp nhau ngay trong khuôn viên.
          </p>
          <form onSubmit={submit} role="search" className="mt-6 flex max-w-2xl gap-2">
            <label htmlFor="hero-search" className="sr-only">
              Tìm đồ
            </label>
            <div className="relative flex-1">
              <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden />
              <input
                id="hero-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Bạn đang tìm gì?"
                className="h-14 w-full rounded-xl border border-slate-300 bg-canvas pl-12 pr-4 text-base outline-none focus:border-ink focus:ring-2 focus:ring-ink/10"
              />
            </div>
            <button type="submit" className="h-14 rounded-xl bg-brand-600 px-6 text-base font-semibold text-white transition-colors hover:bg-brand-500">
              Tìm
            </button>
          </form>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-600">Mọi người hay tìm:</span>
            {suggestions.map((suggestion) => (
              <Link key={suggestion} to={`/?keyword=${encodeURIComponent(suggestion)}`} className="rounded-full border border-slate-300 px-3 py-1.5 text-ink hover:border-ink">
                {suggestion}
              </Link>
            ))}
          </div>
          {status !== 'authenticated' && (
            <p className="mt-6 text-sm text-slate-600">
              Có đồ không dùng nữa?{' '}
              <Link to="/register" className="font-semibold text-brand-700 underline underline-offset-4">
                Đăng ký bằng email trường
              </Link>{' '}
              để đăng tin.
            </p>
          )}
        </div>

        {photos.length >= 3 && (
          <>
            {/* Phones: a swipeable strip under the search box */}
            <div className="scrollbar-none order-first flex gap-2 overflow-x-auto px-3 pt-3 lg:hidden" aria-label="Món vừa được đăng">
              {photos.map((item) => (
                <PhotoLink key={item.id} item={item} className="aspect-square w-32 shrink-0 rounded-xl" />
              ))}
            </div>
            {/* Desktop: a photo wall filling the right half */}
            <div className="hidden grid-cols-3 grid-rows-3 gap-2 p-2 lg:grid" aria-label="Món vừa được đăng">
              {photos.map((item, index) => (
                <PhotoLink
                  key={item.id}
                  item={item}
                  className={cn('min-h-32 rounded-xl', index === 0 && 'col-span-2 row-span-2')}
                  large={index === 0}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

/** A listing photo with its title and price laid over a dark fade at the bottom. */
function PhotoLink({ item, className, large = false }: { item: ItemSummary; className?: string; large?: boolean }) {
  return (
    <Link to={`/items/${item.id}`} className={cn('group relative block overflow-hidden bg-mist', className)}>
      <img
        src={assetUrl(item.thumbnailUrl) ?? undefined}
        alt={item.title}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-2.5 pt-8 text-white">
        <p className={cn('truncate font-medium', large ? 'text-base' : 'text-xs')}>{item.title}</p>
        <p className={cn('font-display font-bold', large ? 'text-xl' : 'text-sm')}>{priceLabel(item.itemType, item.price)}</p>
      </div>
    </Link>
  )
}

/** Category card showing a real photo from that category, falling back to its icon. */
function CategoryTile({
  active,
  onClick,
  label,
  icon,
  photo,
}: {
  active: boolean
  onClick: () => void
  label: string
  icon: string | null
  photo?: string | null
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'group relative flex h-24 w-32 shrink-0 flex-col justify-end overflow-hidden rounded-xl border-2 text-left transition-colors sm:h-28 sm:w-36',
        active ? 'border-brand-600' : photo ? 'border-transparent hover:border-slate-300' : 'border-line hover:border-slate-300',
      )}
    >
      {photo ? (
        <img src={assetUrl(photo) ?? undefined} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center bg-mist pb-6 text-slate-500">
          {icon === null ? <LayoutGrid size={28} aria-hidden /> : <CategoryIcon name={icon} size={28} />}
        </span>
      )}
      <span className={cn('relative p-2 text-sm font-semibold leading-tight', photo ? 'bg-gradient-to-t from-black/80 to-transparent pt-6 text-white' : 'text-ink')}>
        {label}
      </span>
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
