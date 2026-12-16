import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Heart } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { favoritesApi } from '../api/endpoints'
import { ItemCard, ItemCardSkeleton, ItemGrid } from '../components/ItemCard'
import { Pagination } from '../components/Pagination'
import { EmptyState, ErrorBox } from '../components/ui'
import { errorMessage } from '../lib/errors'

/** /me/favorites: listings the student saved, most recently saved first. */
export function FavoritesPage() {
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page')) || 0
  const favorites = useQuery({
    queryKey: ['favorites', 'list', page],
    queryFn: () => favoritesApi.list(page),
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <div className="mb-7 flex items-center gap-4 border-b border-line pb-5">
        <span className="shrink-0 text-brand-700" aria-hidden>
          <Heart size={30} strokeWidth={1.4} />
        </span>
        <div>
          <h1 className="text-ink">Tin đã lưu</h1>
          <p className="mt-1 text-sm text-slate-600">Xem lại những món bạn đã bấm tim.</p>
        </div>
      </div>
      {favorites.isPending ? (
        <ItemGrid>
          {[0, 1, 2, 3].map((index) => (
            <ItemCardSkeleton key={index} />
          ))}
        </ItemGrid>
      ) : favorites.isError ? (
        <ErrorBox message={errorMessage(favorites.error)} />
      ) : favorites.data.content.length === 0 ? (
        <EmptyState
          icon={<Heart size={26} />}
          title="Chưa lưu tin nào"
          description="Bấm biểu tượng trái tim trên tin đăng để lưu lại và xem sau."
          action={
            <Link to="/" className="inline-flex items-center gap-1 rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">
              Khám phá tin đăng
            </Link>
          }
        />
      ) : (
        <>
          <ItemGrid>
            {favorites.data.content.map((item) => (
              <ItemCard key={item.id} item={item} showStatus />
            ))}
          </ItemGrid>
          <Pagination page={favorites.data.page} totalPages={favorites.data.totalPages} onChange={(next) => setParams(next ? { page: String(next) } : {})} />
        </>
      )}
    </div>
  )
}
