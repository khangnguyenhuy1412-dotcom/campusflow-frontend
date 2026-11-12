import { Link } from 'react-router'
import { assetUrl } from '../api/client'
import type { ItemSummary } from '../api/types'
import { CONDITION_LABELS, priceLabel, timeAgo } from '../lib/format'

export function ItemCard({ item }: { item: ItemSummary }) {
  const thumbnail = assetUrl(item.thumbnailUrl)
  return (
    <Link
      to={`/items/${item.id}`}
      className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="aspect-square bg-slate-100">
        {thumbnail ? (
          <img src={thumbnail} alt={item.title} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">Chưa có ảnh</div>
        )}
      </div>
      <div className="space-y-1 p-3">
        <h3 className="line-clamp-2 text-sm font-medium group-hover:text-brand-700">{item.title}</h3>
        <p className={`font-semibold ${item.itemType === 'SALE' ? 'text-red-600' : 'text-brand-700'}`}>
          {priceLabel(item.itemType, item.price)}
        </p>
        <p className="text-xs text-slate-500">
          {CONDITION_LABELS[item.condition]} · {timeAgo(item.createdAt)}
        </p>
        {item.owner.university && <p className="truncate text-xs text-slate-400">{item.owner.university}</p>}
      </div>
    </Link>
  )
}
