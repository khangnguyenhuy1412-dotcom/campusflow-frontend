import { ImageOff, MapPin, Truck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { assetUrl } from '../api/client'
import type { ItemSummary } from '../api/types'
import { CONDITION_LABELS, ITEM_TYPE_LABELS, priceLabel, STATUS_LABELS, timeAgo } from '../lib/format'
import { cn } from '../lib/cn'
import { FavoriteButton } from './FavoriteButton'
import { Skeleton } from './ui'

const NEW_FOR_MS = 48 * 60 * 60 * 1000

/** The one tag shown on the photo: giveaway/exchange first, otherwise "Mới đăng" or the item's condition. */
function cardTag(item: ItemSummary): string | null {
  if (item.itemType !== 'SALE') return ITEM_TYPE_LABELS[item.itemType]
  if (Date.now() - new Date(item.createdAt).getTime() < NEW_FOR_MS) return 'Mới đăng'
  if (item.condition === 'NEW' || item.condition === 'LIKE_NEW') return CONDITION_LABELS[item.condition]
  return null
}

/**
 * Listing card: white card with a soft lavender shadow, photo on top with one violet tag,
 * then the title, the price in bold violet and the place with the save heart.
 */
export function ItemCard({ item, showStatus = false, className }: { item: ItemSummary; showStatus?: boolean; className?: string }) {
  const thumbnail = assetUrl(item.thumbnailUrl)
  const free = item.itemType === 'GIVEAWAY'
  const tag = cardTag(item)
  const place = item.location ?? item.owner.university
  return (
    <Link
      to={`/items/${item.id}`}
      className={cn(
        'group flex flex-col overflow-hidden rounded-2xl border border-line/70 bg-surface shadow-card transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-card-hover',
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-mist">
        {thumbnail ? (
          <img src={thumbnail} alt={item.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-slate-400">
            <ImageOff size={26} aria-hidden />
            <span className="text-xs">Chưa có ảnh</span>
          </div>
        )}
        {tag && (
          <span className={cn('absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white', free ? 'bg-deal-600' : 'bg-brand-600')}>
            {tag}
          </span>
        )}
        {item.shippingAvailable && (
          <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-brand-700 shadow-sm">
            <Truck size={12} aria-hidden /> Có ship
          </span>
        )}
        {showStatus && item.status !== 'AVAILABLE' && (
          <span className="absolute inset-x-0 bottom-0 bg-black/70 px-2 py-1 text-center text-xs font-semibold text-white">
            {STATUS_LABELS[item.status]}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <h3 className="line-clamp-1 text-[15px] font-semibold leading-snug tracking-normal text-ink" title={item.title}>
          {item.title}
        </h3>
        <p className={cn('text-lg font-extrabold leading-tight', free ? 'text-deal-700' : 'text-brand-600')}>{priceLabel(item.itemType, item.price)}</p>
        <div className="mt-auto flex items-center gap-2 pt-1">
          <p className="flex min-w-0 flex-1 items-center gap-1 text-xs text-slate-500" title={place ?? undefined}>
            <MapPin size={13} className="shrink-0" aria-hidden />
            <span className="truncate">{place ?? timeAgo(item.createdAt)}</span>
          </p>
          <FavoriteButton itemId={item.id} ownerId={item.owner.id} className="-my-1 -mr-1.5" />
        </div>
      </div>
    </Link>
  )
}

export function ItemCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-line/70 bg-surface shadow-card">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-2 p-3.5">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  )
}

export function ItemGrid({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={['grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5', className].join(' ')}>{children}</div>
}
