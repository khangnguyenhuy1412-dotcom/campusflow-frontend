import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowRight, Grid2X2, Heart, List } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { favoritesApi } from '../api/endpoints'
import { ItemCard, ItemCardSkeleton, ItemGrid } from '../components/ItemCard'
import { Pagination } from '../components/Pagination'
import { EmptyState, ErrorBox } from '../components/ui'
import { errorMessage } from '../lib/errors'

/** /me/favorites: listings the student saved, most recently saved first. */
export function FavoritesPage() {
  const [isList, setIsList] = useState(true)
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page')) || 0
  const favorites = useQuery({
    queryKey: ['favorites', 'list', page],
    queryFn: () => favoritesApi.list(page),
    placeholderData: keepPreviousData,
  })

  return (
    <div className="saved-page">
      <div className="page-heading mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1>Tin đã lưu {favorites.data && <em className="text-brand-700">({favorites.data.totalElements})</em>}</h1>
          <p className="mt-2 text-sm text-slate-600">Lưu tin để xem lại. Người khác vẫn có thể nhận món đồ trước bạn.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-brand-700 hover:underline">
            Khám phá thêm <ArrowRight size={16} aria-hidden />
          </Link>
          <div className="saved-switch" role="group" aria-label="Cách hiển thị">
            <button type="button" aria-label="Danh sách" aria-pressed={isList} onClick={() => setIsList(true)}><List size={18} /></button>
            <button type="button" aria-label="Lưới" aria-pressed={!isList} onClick={() => setIsList(false)}><Grid2X2 size={17} /></button>
          </div>
        </div>
      </div>
      {favorites.isPending ? (
        <ItemGrid className={isList ? 'saved-list' : ''}>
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
          <ItemGrid className={isList ? 'saved-list' : ''}>
            {favorites.data.content.map((item) => (
              <ItemCard key={item.id} item={item} showStatus compact={isList} />
            ))}
          </ItemGrid>
          <Pagination page={favorites.data.page} totalPages={favorites.data.totalPages} onChange={(next) => setParams(next ? { page: String(next) } : {})} />
        </>
      )}
    </div>
  )
}
