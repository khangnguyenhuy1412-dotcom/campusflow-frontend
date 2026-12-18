import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowRight, LayoutGrid, PackageSearch, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { catalogApi, itemsApi } from '../api/endpoints'
import type { ItemCondition, ItemSearchParams, ItemSort, ItemType } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { FilterPanel } from '../components/FilterPanel'
import { CategoryMenu } from '../components/CategoryMenu'
import { CategoryIcon } from '../components/CategoryIcon'
import { CampusStory, CampusTopics } from '../components/CampusHighlights'
import { RewardShowcase } from '../components/RewardShowcase'
import { WeeklyHighlights } from '../components/WeeklyHighlights'
import { getCampusTopics } from '../components/campusTopics'
import { ItemCard, ItemCardSkeleton, ItemGrid } from '../components/ItemCard'
import { Pagination } from '../components/Pagination'
import { EmptyState, ErrorBox } from '../components/ui'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { CONDITION_LABELS, formatPrice, ITEM_TYPE_LABELS } from '../lib/format'

const PAGE_SIZE = 24

const SORT_LABELS: Record<ItemSort, string> = {
  NEWEST: 'Mới nhất',
  OLDEST: 'Cũ nhất',
  PRICE_ASC: 'Giá thấp → cao',
  PRICE_DESC: 'Giá cao → thấp',
}

const TYPE_TABS: { value: ItemType | undefined; label: string }[] = [
  { value: undefined, label: 'Tất cả' },
  { value: 'SALE', label: 'Đang bán' },
  { value: 'GIVEAWAY', label: 'Cho tặng' },
  { value: 'EXCHANGE', label: 'Trao đổi' },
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
  'h-11 cursor-pointer rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink focus:border-brand-600'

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
  const showCover = !hasFilters && !filters.page
  const topics = getCampusTopics(categories.data)
  const activeLabels = [
    { key: 'categoryId', label: activeCategory?.name },
    { key: 'condition', label: filters.condition && CONDITION_LABELS[filters.condition] },
    { key: 'minPrice', label: filters.minPrice !== undefined && 'Từ ' + formatPrice(filters.minPrice) },
    { key: 'maxPrice', label: filters.maxPrice !== undefined && 'Đến ' + formatPrice(filters.maxPrice) },
    { key: 'sameUniversity', label: filters.sameUniversity && 'Cùng trường' },
  ].filter(({ label }) => label)

  return (
    <div className="market">
      {showCover && <Hero hasTopics={topics.length > 0} />}

      {showCover && <RewardShowcase />}
      <CategoryMenu>
        <div className="market-categories">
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
      </CategoryMenu>

      <section id="tin-moi" aria-labelledby="listing-heading" className="scroll-mt-28 space-y-3 sm:space-y-4" tabIndex={-1}>
        <div className="listing-toolbar">
          <div className="listing-title">
            <h2 id="listing-heading" className="display-title">
              {filters.keyword ? (
                <>
                  Kết quả cho <span className="text-gradient">“{filters.keyword}”</span>
                </>
              ) : (
                (activeCategory?.name ?? (hasFilters || filters.sort ? 'Tin đăng' : 'Tin mới đăng'))
              )}
            </h2>
            {items.data && <p>({items.data.totalElements}<span className="sr-only"> tin đăng</span>)</p>}
          </div>
          <div className="listing-tools">
            <select
              aria-label="Sắp xếp"
              value={filters.sort ?? 'NEWEST'}
              onChange={(event) => update('sort', event.target.value === 'NEWEST' ? undefined : event.target.value)}
              className="sort-select"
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
                'flex h-11 items-center gap-1.5 rounded-xl border px-2.5 text-sm font-semibold transition-colors max-[374px]:px-1.5 max-[374px]:text-xs sm:gap-2 sm:px-3.5',
                showFilters || advancedCount ? 'border-brand-300 bg-brand-50 text-brand-700' : 'border-line bg-surface text-ink hover:border-brand-300',
              )}
            >
              <SlidersHorizontal size={16} className="max-[350px]:hidden" /> Bộ lọc
              {advancedCount > 0 && <span className="rounded-full bg-surface px-1.5 text-xs font-bold text-ink">{advancedCount}</span>}
            </button>
          </div>
          <div className="listing-types">
            {TYPE_TABS.map(({ value, label }) => (
              <button
                key={label}
                onClick={() => update('type', value)}
                aria-pressed={filters.type === value}
                className="type-tab"
              >
                {label}
              </button>
            ))}
            {hasFilters && (
              <button onClick={() => setParams({})} className="flex min-h-10 shrink-0 items-center gap-1 rounded-full px-1 text-xs font-medium text-rose-700 hover:bg-rose-50 sm:px-2 sm:text-sm">
                <X size={15} /> Xóa lọc
              </button>
            )}
          </div>
        </div>

        {activeLabels.length > 0 && (
          <div className="filter-chips" aria-label="Bộ lọc đang dùng">
            {activeLabels.map(({ key, label }) => (
              <button type="button" key={key} onClick={() => update(key, undefined)} aria-label={`Bỏ lọc ${label}`}>
                {label} <X size={14} aria-hidden />
              </button>
            ))}
          </div>
        )}

        {showFilters && (
          <FilterPanel onDismiss={() => setShowFilters(false)}>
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
                <p className="flex h-10 items-center text-xs text-slate-600">Đăng nhập bằng email trường để lọc theo trường</p>
              )}
            </div>
          </FilterPanel>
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
              <div className="flex flex-wrap justify-center gap-2">
                {hasFilters && (
                  <button type="button" onClick={() => setParams({})} className="min-h-11 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-500">
                    Xóa bộ lọc
                  </button>
                )}
                <Link to="/wanted" className="inline-flex min-h-11 items-center rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100">
                  Đăng tin tìm đồ
                </Link>
              </div>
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

      {showCover && (
        <>
          {topics.length > 0 && <CampusTopics topics={topics} />}
          <WeeklyHighlights />
          <CampusStory />
        </>
      )}
    </div>
  )
}

function Hero({ hasTopics }: { hasTopics: boolean }) {
  const { status } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const suggestions = ['Giáo trình Giải tích', 'Máy tính Casio', 'Quạt mini', 'Xe đạp']

  function submit(event: FormEvent) {
    event.preventDefault()
    if (query.trim()) navigate('/?keyword=' + encodeURIComponent(query.trim()))
  }

  return (
    <section className="market-hero">
      <div className="market-intro">
        <p className="market-eyebrow">Chợ sinh viên</p>
        <h1>Đồ cũ, <span>bạn mới.</span></h1>
        <p className="market-description">Mua bán, trao đổi và cho tặng đồ trong cộng đồng sinh viên.</p>
      </div>
      <div className="finder" onKeyDown={(event) => {
        if (event.key === 'Escape' && event.target instanceof HTMLElement) event.target.blur()
      }}>
        <form onSubmit={submit} role="search" aria-label="Tìm đồ trong CampusFlow" className="market-search">
          <div className="relative min-w-0 flex-1">
            <Search size={20} strokeWidth={1.6} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" aria-hidden />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Bạn đang tìm món gì?"
              aria-label="Từ khóa tìm đồ"
              className="h-11 w-full bg-transparent pl-10 pr-2 text-base outline-none placeholder:text-[#695f56] sm:text-[15px]"
            />
          </div>
          <button type="submit">Tìm đồ <ArrowRight size={18} aria-hidden /></button>
        </form>
        <div className="finder-choices">
          <ul className="market-suggestions" aria-label="Gợi ý tìm kiếm">
            {suggestions.map((suggestion) => (
              <li key={suggestion} className="shrink-0">
                <Link to={'/?keyword=' + encodeURIComponent(suggestion)}>
                  {suggestion}
                </Link>
              </li>
            ))}
          </ul>
          <div className="market-actions">
            <a href="#tin-moi" className="inline-flex min-h-10 items-center gap-1.5 hover:underline">
              Xem tin mới <ArrowDown size={15} aria-hidden />
            </a>
            <Link to={status === 'authenticated' ? '/items/new' : '/register'} className="inline-flex min-h-10 items-center gap-1 text-brand-700 hover:underline">
              <Plus size={16} aria-hidden /> {status === 'authenticated' ? 'Đăng tin' : 'Đăng ký để đăng tin'}
            </Link>
          </div>
        </div>
      </div>
      <nav aria-label="Khám phá CampusFlow" className="campus-jumps">
        {hasTopics && <a href="#theo-chu-de">Khám phá theo chủ đề <ArrowDown size={14} aria-hidden /></a>}
        <a href="#ve-campusflow">Về CampusFlow <ArrowDown size={14} aria-hidden /></a>
      </nav>
    </section>
  )
}

function CategoryTile({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: string | null }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="market-category"
    >
      <span aria-hidden>
        {icon === null ? <LayoutGrid size={20} /> : <CategoryIcon name={icon} size={21} />}
      </span>
      <span>{label}</span>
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
