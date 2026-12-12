import { ImageOff, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { assetUrl } from '../api/client'
import type { ItemSummary, ItemType } from '../api/types'
import { CONDITION_LABELS, ITEM_TYPE_LABELS, priceLabel, STATUS_LABELS, timeAgo } from '../lib/format'
import { FavoriteButton } from './FavoriteButton'
import { Avatar, Skeleton } from './ui'
import { cn } from '../lib/cn'

// One solid colour per listing type, readable on any photo
const TYPE_STYLES: Record<ItemType, string> = {
  SALE: 'bg-brand-600 text-white',
  GIVEAWAY: 'bg-deal-700 text-white',
  EXCHANGE: 'bg-amber-400 text-amber-950',
}

export function ItemCard({ item, showStatus = false }: { item: ItemSummary; showStatus?: boolean }) {
  const thumbnail = assetUrl(item.thumbnailUrl)
  return (
    <Link
      to={`/items/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border-2 border-brand-100 bg-white transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-brand-600 hover:shadow-block"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-50">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-brand-300">
            <ImageOff size={28} />
            <span className="text-xs">Chưa có ảnh</span>
          </div>
        )}
        <span className={cn('absolute left-3 top-3 rounded-lg px-2.5 py-1 text-xs font-bold', TYPE_STYLES[item.itemType])}>
          {ITEM_TYPE_LABELS[item.itemType]}
        </span>
        {showStatus && item.status !== 'AVAILABLE' && (
          <span className="absolute right-3 top-3 rounded-lg bg-ink px-2.5 py-1 text-xs font-bold text-white">
            {STATUS_LABELS[item.status]}
          </span>
        )}
        <FavoriteButton itemId={item.id} ownerId={item.owner.id} className="absolute bottom-3 right-3" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <h3 className="line-clamp-2 min-h-10 font-sans text-sm font-semibold leading-5 text-slate-800 group-hover:text-brand-700">{item.title}</h3>
        <p className={cn('font-display text-lg font-extrabold', item.itemType === 'SALE' ? 'text-brand-700' : item.itemType === 'GIVEAWAY' ? 'text-deal-700' : 'text-amber-700')}>
          {priceLabel(item.itemType, item.price)}
        </p>
        <p className="text-xs text-slate-500">
          {CONDITION_LABELS[item.condition]} · {timeAgo(item.createdAt)}
        </p>
        <div className="mt-auto flex items-center gap-2 border-t-2 border-brand-50 pt-2.5">
          <Avatar name={item.owner.fullName} url={item.owner.avatarUrl} size={22} className="ring-1" />
          <span className="truncate text-xs text-slate-500">{item.owner.fullName}</span>
          {item.location && (
            <span className="ml-auto hidden min-w-0 items-center gap-0.5 text-xs text-slate-500 sm:flex" title={item.location}>
              <MapPin size={12} className="shrink-0" />
              <span className="max-w-24 truncate">{item.location}</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

export function ItemCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-brand-100 bg-white">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-2 p-3.5">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-5 w-1/3" />
      </div>
    </div>
  )
}

export function ItemGrid({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4', className)}>{children}</div>
}
