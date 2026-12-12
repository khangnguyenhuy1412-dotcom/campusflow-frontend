import { ImageOff, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { assetUrl } from '../api/client'
import type { ItemSummary } from '../api/types'
import { CONDITION_LABELS, ITEM_TYPE_LABELS, priceLabel, STATUS_LABELS, timeAgo } from '../lib/format'
import { FavoriteButton } from './FavoriteButton'
import { Skeleton } from './ui'

/**
 * Photo-first listing tile, as in the second-hand apps students already use: the photo carries the
 * card, the price is the one highlighted thing, everything else is small grey text. No frame, no lift.
 */
export function ItemCard({ item, showStatus = false }: { item: ItemSummary; showStatus?: boolean }) {
  const thumbnail = assetUrl(item.thumbnailUrl)
  const free = item.itemType !== 'SALE'
  return (
    <Link to={`/items/${item.id}`} className="group flex flex-col gap-2.5 rounded-xl">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-mist">
        {thumbnail ? (
          <img src={thumbnail} alt={item.title} loading="lazy" className="h-full w-full object-cover transition-opacity group-hover:opacity-90" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-slate-400">
            <ImageOff size={26} aria-hidden />
            <span className="text-xs">Chưa có ảnh</span>
          </div>
        )}
        {item.itemType !== 'SALE' && (
          <span className="absolute left-2 top-2 rounded-md bg-surface px-2 py-0.5 text-xs font-semibold text-ink">
            {ITEM_TYPE_LABELS[item.itemType]}
          </span>
        )}
        {showStatus && item.status !== 'AVAILABLE' && (
          <span className="absolute inset-x-0 bottom-0 bg-black/75 px-2 py-1 text-center text-xs font-semibold text-white">
            {STATUS_LABELS[item.status]}
          </span>
        )}
        <FavoriteButton itemId={item.id} ownerId={item.owner.id} className="absolute right-2 top-2" />
      </div>
      <div className="flex flex-col gap-0.5 px-0.5">
        <p className="font-display text-lg font-bold leading-tight">
          <span className={free ? 'text-deal-700' : 'marker text-ink'}>{priceLabel(item.itemType, item.price)}</span>
        </p>
        <h3 className="line-clamp-2 font-sans text-sm font-normal leading-5 tracking-normal text-ink group-hover:underline">{item.title}</h3>
        <p className="flex flex-wrap gap-x-2 text-xs text-slate-500">
          <span>{CONDITION_LABELS[item.condition]}</span>
          <span>{timeAgo(item.createdAt)}</span>
        </p>
        {item.location && (
          <p className="flex min-w-0 items-center gap-1 text-xs text-slate-500" title={item.location}>
            <MapPin size={12} className="shrink-0" aria-hidden />
            <span className="truncate">{item.location}</span>
          </p>
        )}
      </div>
    </Link>
  )
}

export function ItemCardSkeleton() {
  return (
    <div className="flex flex-col gap-2.5">
      <Skeleton className="aspect-square rounded-xl" />
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  )
}

export function ItemGrid({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={['grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5', className].join(' ')}>{children}</div>
}
