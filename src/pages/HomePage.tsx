import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowRight, Gift, PackageSearch, Repeat2, ShieldCheck, SlidersHorizontal, Tag, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { catalogApi, itemsApi } from '../api/endpoints'
import type { ItemCondition, ItemSearchParams, ItemSort, ItemType } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { CategoryIcon } from '../components/CategoryIcon'
import { ItemCard, ItemCardSkeleton, ItemGrid } from '../components/ItemCard'
import { Pagination } from '../components/Pagination'
import { EmptyState, ErrorBox } from '../components/ui'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { CONDITION_LABELS, ITEM_TYPE_LABELS } from '../lib/format'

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
  'h-11 cursor-pointer rounded-xl border-2 border-brand-100 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15'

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

  return (
    <div className="space-y-8">
      {!hasFilters && !filters.page && <Hero />}

      <section aria-label="Danh mục">
        <div className="scrollbar-none -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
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

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-ink">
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
                'flex h-11 items-center gap-2 rounded-xl border-2 px-3.5 text-sm font-semibold transition-colors',
                showFilters || advancedCount ? 'border-brand-600 bg-brand-600 text-white' : 'border-brand-100 bg-white text-slate-800 hover:border-brand-400',
              )}
            >
              <SlidersHorizontal size={16} /> Bộ lọc
              {advancedCount > 0 && <span className="rounded-full bg-white px-1.5 text-xs font-bold text-brand-700">{advancedCount}</span>}
            </button>
          </div>
        </div>

        <div className="scrollbar-none flex gap-2 overflow-x-auto">
          {TYPE_TABS.map(({ value, label, icon: Icon }) => (
            <button
              key={label}
              onClick={() => update('type', value)}
              className={cn(
                'flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors',
                filters.type === value ? 'border-ink bg-ink text-white' : 'border-brand-100 bg-white text-slate-700 hover:border-brand-400',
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
          <div className="grid animate-fade-in gap-3 rounded-2xl border-2 border-brand-100 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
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
                <label className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border-2 border-brand-100 px-3">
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
              <Link to="/wanted" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-block-sm hover:bg-brand-700">
                Đăng tin tìm đồ <ArrowRight size={16} />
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

function Hero() {
  const { status } = useAuth()
  return (
    <section className="relative overflow-hidden rounded-3xl bg-brand-600 px-6 py-10 text-white sm:px-10 sm:py-14">
      {/* Geometric blocks: decoration only */}
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-[2.5rem] bg-brand-500 rotate-12" />
      <div aria-hidden className="pointer-events-none absolute -bottom-12 right-1/3 hidden h-32 w-32 rounded-full bg-amber-400 lg:block" />
      <div aria-hidden className="pointer-events-none absolute bottom-8 right-10 hidden h-16 w-16 rounded-2xl bg-deal-600 -rotate-12 lg:block" />
      <div className="relative grid items-center gap-8 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-800">
            <ShieldCheck size={14} className="text-deal-700" /> Chỉ dành cho sinh viên đã xác thực email .edu.vn
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] sm:text-5xl lg:text-6xl">
            Đồ cũ của bạn,
            <br />
            <span className="text-amber-300">kho báu</span> của bạn cùng trường.
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-brand-50">
            Mua bán, trao đổi và cho tặng giáo trình, đồ dùng phòng trọ, thiết bị học tập — an toàn, nhanh gọn, ngay trong khuôn viên trường.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to={status === 'authenticated' ? '/items/new' : '/register'}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-brand-800 shadow-block-ink transition-transform hover:-translate-y-0.5 active:translate-y-1 active:shadow-none"
            >
              {status === 'authenticated' ? 'Đăng tin ngay' : 'Tham gia miễn phí'} <ArrowRight size={18} />
            </Link>
            <Link
              to="/wanted"
              className="inline-flex h-12 items-center gap-2 rounded-xl border-2 border-white/70 px-6 text-sm font-bold text-white transition-colors hover:bg-white hover:text-brand-800"
            >
              <PackageSearch size={18} /> Tìm món bạn cần
            </Link>
          </div>
        </div>
        <div className="hidden gap-3 lg:grid">
          {[
            { icon: Tag, title: 'Thanh lý giá sinh viên', text: 'Giáo trình, laptop, xe đạp… rẻ hơn mua mới', tone: 'bg-white text-ink', iconTone: 'bg-brand-600 text-white' },
            { icon: Repeat2, title: 'Đổi đồ không cần tiền', text: 'Đề nghị đổi món của bạn lấy món bạn cần', tone: 'bg-amber-300 text-amber-950', iconTone: 'bg-amber-950 text-amber-300' },
            { icon: Gift, title: 'Cho tặng, lan tỏa', text: 'Đồ còn dùng tốt, trao lại cho khóa sau', tone: 'bg-deal-100 text-deal-800', iconTone: 'bg-deal-700 text-white' },
          ].map(({ icon: Icon, title, text, tone, iconTone }) => (
            <div key={title} className={cn('flex items-center gap-4 rounded-2xl p-4 shadow-block-ink', tone)}>
              <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', iconTone)}>
                <Icon size={20} aria-hidden />
              </span>
              <div>
                <p className="font-display font-bold">{title}</p>
                <p className="text-sm opacity-80">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function CategoryTile({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: string | null }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'group flex w-28 shrink-0 flex-col items-center gap-2 rounded-2xl border-2 p-3 text-center transition-[transform,border-color,box-shadow] duration-150 sm:w-auto',
        active ? 'border-brand-600 bg-brand-600 shadow-block' : 'border-brand-100 bg-white hover:-translate-y-0.5 hover:border-brand-400',
      )}
    >
      <span
        className={cn(
          'flex h-11 w-11 items-center justify-center rounded-xl transition-colors',
          active ? 'bg-white text-brand-700' : 'bg-brand-50 text-brand-700 group-hover:bg-brand-100',
        )}
      >
        {icon === null ? <Tag size={20} /> : <CategoryIcon name={icon} size={20} />}
      </span>
      <span className={cn('line-clamp-2 text-xs font-semibold leading-4', active ? 'text-white' : 'text-slate-700')}>{label}</span>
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
        className="h-11 w-full rounded-xl border-2 border-brand-100 bg-white px-3 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
      />
    </label>
  )
}
