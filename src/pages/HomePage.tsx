import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { catalogApi, itemsApi } from '../api/endpoints'
import type { ItemCondition, ItemSearchParams, ItemSort, ItemType } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { ItemCard } from '../components/ItemCard'
import { Pagination } from '../components/Pagination'
import { ErrorBox, Spinner } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { CONDITION_LABELS, ITEM_TYPE_LABELS } from '../lib/format'

const PAGE_SIZE = 24

const SORT_LABELS: Record<ItemSort, string> = {
  NEWEST: 'Mới nhất',
  OLDEST: 'Cũ nhất',
  PRICE_ASC: 'Giá thấp → cao',
  PRICE_DESC: 'Giá cao → thấp',
}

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

const SELECT_CLASS = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500'

export function HomePage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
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

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => update('categoryId', undefined)}
          className={`rounded-full px-3 py-1.5 text-sm ${!filters.categoryId ? 'bg-brand-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'}`}
        >
          Tất cả
        </button>
        {categories.data?.map((category) => (
          <button
            key={category.id}
            onClick={() => update('categoryId', String(category.id))}
            className={`rounded-full px-3 py-1.5 text-sm ${filters.categoryId === category.id ? 'bg-brand-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'}`}
          >
            {category.name}
          </button>
        ))}
      </section>

      <section className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <select
          aria-label="Hình thức"
          value={filters.type ?? ''}
          onChange={(event) => update('type', event.target.value || undefined)}
          className={SELECT_CLASS}
        >
          <option value="">Mọi hình thức</option>
          {Object.entries(ITEM_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Tình trạng"
          value={filters.condition ?? ''}
          onChange={(event) => update('condition', event.target.value || undefined)}
          className={SELECT_CLASS}
        >
          <option value="">Mọi tình trạng</option>
          {Object.entries(CONDITION_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <PriceInput label="Giá từ" value={filters.minPrice} onCommit={(value) => update('minPrice', value)} />
        <PriceInput label="Đến" value={filters.maxPrice} onCommit={(value) => update('maxPrice', value)} />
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
        {canFilterUniversity && (
          <label className="flex items-center gap-2 py-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(filters.sameUniversity)}
              onChange={(event) => update('sameUniversity', event.target.checked ? 'true' : undefined)}
              className="h-4 w-4 accent-brand-600"
            />
            Cùng trường với tôi
          </label>
        )}
        {hasFilters && (
          <button onClick={() => setParams({})} className="py-2 text-sm text-slate-500 hover:text-slate-800">
            Xóa bộ lọc
          </button>
        )}
      </section>

      {filters.keyword && (
        <p className="text-sm text-slate-600">
          Kết quả cho <span className="font-semibold">“{filters.keyword}”</span>
          {items.data && ` — ${items.data.totalElements} tin`}
        </p>
      )}

      {items.isPending ? (
        <Spinner />
      ) : items.isError ? (
        <ErrorBox message={errorMessage(items.error)} />
      ) : items.data.content.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 py-16 text-center text-slate-500">
          Chưa có tin nào phù hợp. Thử bỏ bớt bộ lọc nhé.
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 ${items.isPlaceholderData ? 'opacity-60' : ''}`}
          >
            {items.data.content.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
          <Pagination page={items.data.page} totalPages={items.data.totalPages} onChange={changePage} />
        </>
      )}
    </div>
  )
}

/** Price box that only updates the search when the user leaves the field or presses Enter. */
function PriceInput({ label, value, onCommit }: { label: string; value?: number; onCommit: (value?: string) => void }) {
  return (
    <label className="text-sm">
      <span className="mb-1 block text-xs text-slate-500">{label}</span>
      <input
        key={value ?? 'empty'}
        type="number"
        min={0}
        step={1000}
        defaultValue={value}
        placeholder="đ"
        onBlur={(event) => {
          const next = event.target.value
          if (next !== (value?.toString() ?? '')) onCommit(next || undefined)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
        className="w-32 rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-brand-500"
      />
    </label>
  )
}
