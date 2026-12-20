import { MapPin, Truck } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { assetUrl } from '../api/client'
import type { ItemSummary } from '../api/types'
import { CONDITION_LABELS, priceLabel, STATUS_LABELS, timeAgo } from '../lib/format'
import { FavoriteButton } from './FavoriteButton'
import { Avatar, Skeleton } from './ui'

/** Decorative art only. Keep the missing-photo label visible even if the artwork fails to load. */
export function MissingPhoto({ icon }: { icon: string | null }) {
  return (
    <div className="market-placeholder" data-icon={icon}>
      <span className="category-art" aria-hidden />
      <span>Chưa có ảnh</span>
    </div>
  )
}

export function ItemCard({ item, showStatus = false, compact = false }: { item: ItemSummary; showStatus?: boolean; compact?: boolean }) {
  const thumbnail = assetUrl(item.thumbnailUrl)
  const [failedThumbnail, setFailedThumbnail] = useState<string | null>(null)

  return (
    <article className="listing-card group relative flex min-w-0 flex-col">
      <div className="listing-media relative aspect-[4/3] overflow-hidden bg-mist">
        {thumbnail && thumbnail !== failedThumbnail ? (
          <img
            src={thumbnail}
            alt=""
            loading="lazy"
            onError={() => setFailedThumbnail(thumbnail)}
            className="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.035]"
          />
        ) : (
          <MissingPhoto icon={item.category.iconUrl} />
        )}
        {showStatus && !compact && item.status !== 'AVAILABLE' && (
          <span className="absolute left-2 top-2 max-w-[calc(100%-3.5rem)] rounded-md bg-surface px-2 py-0.5 text-xs font-semibold text-ink">
            {STATUS_LABELS[item.status]}
          </span>
        )}
      </div>
      <div className="listing-copy flex flex-1 flex-col gap-1 pt-2.5 sm:pt-3.5">
        <h3 className="font-sans text-sm font-medium leading-snug tracking-[-0.02em] text-ink max-xl:min-h-[2.75em] sm:text-base">
          <Link to={`/items/${item.id}`} className="line-clamp-2 break-words text-pretty after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand-600 group-hover:text-brand-700">
            {item.title}
          </Link>
        </h3>
        <p className={`text-base font-semibold leading-snug tracking-tight [overflow-wrap:anywhere] sm:text-lg ${item.itemType === 'SALE' ? 'text-brand-700' : 'text-deal-700'}`}>
          {priceLabel(item.itemType, item.price)}
        </p>
        <p className="listing-condition flex flex-wrap items-center gap-x-2 text-[11px] text-slate-600 sm:text-xs">
          <span>{CONDITION_LABELS[item.condition]}</span>
          <span className="whitespace-nowrap">{timeAgo(item.createdAt)}</span>
          {item.shippingAvailable && (
            <span className="flex items-center gap-1 whitespace-nowrap text-brand-700">
              <Truck size={12} aria-hidden /> Có ship
            </span>
          )}
        </p>
        <div className="listing-byline mt-auto flex min-w-0 flex-col gap-1 text-[11px] text-slate-600 sm:text-xs lg:flex-row lg:flex-wrap lg:justify-between lg:gap-x-2">
          <span className="flex min-w-0 items-center gap-1.5">
            {item.owner.avatarUrl && <Avatar name={item.owner.fullName} url={item.owner.avatarUrl} size={18} className="ring-0" />}
            <span className="truncate">{item.owner.fullName}</span>
          </span>
          {item.location && (
            <p className="flex min-w-0 items-center gap-1 text-[11px] sm:text-xs" title={item.location}>
              <MapPin size={12} className="shrink-0" aria-hidden />
              <span className="truncate">{item.location}</span>
            </p>
          )}
        </div>
      </div>
      {compact && (
        <p className={`saved-status ${item.status === 'AVAILABLE' ? 'text-deal-700' : 'text-brand-700'}`}>
          {item.status === 'AVAILABLE' ? 'Còn nhận yêu cầu' : STATUS_LABELS[item.status]}
        </p>
      )}
      <FavoriteButton itemId={item.id} ownerId={item.owner.id} className="absolute right-0 top-0 z-10 sm:right-1.5 sm:top-1.5" />
    </article>
  )
}

export function ItemCardSkeleton() {
  return (
    <div className="overflow-hidden">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-2 pt-3">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-4 h-6 w-3/4" />
      </div>
    </div>
  )
}

export function ItemGrid({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={['listing-grid grid grid-cols-2 gap-x-3.5 gap-y-6 sm:gap-x-6 sm:gap-y-8 md:grid-cols-3 lg:grid-cols-4', className].join(' ')}>{children}</div>
}
