import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { assetUrl } from '../api/client'
import { itemsApi } from '../api/endpoints'
import type { ItemDetail } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { CommentSection } from '../components/CommentSection'
import { Avatar, Badge, Card, ErrorBox, Spinner } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { CONDITION_LABELS, formatRating, ITEM_TYPE_LABELS, priceLabel, STATUS_LABELS, timeAgo } from '../lib/format'
import { NotFoundPage } from './NotFoundPage'

export function ItemDetailPage() {
  const id = Number(useParams().id)
  const valid = Number.isInteger(id) && id > 0
  const item = useQuery({ queryKey: ['item', id], queryFn: () => itemsApi.get(id), enabled: valid })

  if (!valid) return <NotFoundPage />
  if (item.isPending) return <Spinner />
  if (item.isError) return <ErrorBox message={errorMessage(item.error)} />

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Gallery key={item.data.id} item={item.data} />
        <ItemInfo item={item.data} />
      </div>
      <Card>
        <h2 className="mb-2 font-semibold">Mô tả</h2>
        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{item.data.description}</p>
        {item.data.exchangePreference && (
          <p className="mt-4 text-sm">
            <span className="font-medium">Muốn đổi lấy: </span>
            {item.data.exchangePreference}
          </p>
        )}
      </Card>
      <CommentSection item={item.data} />
    </div>
  )
}

function Gallery({ item }: { item: ItemDetail }) {
  const images = [...item.images].sort((a, b) => a.sortOrder - b.sortOrder)
  const [selected, setSelected] = useState(0)
  const current = images[selected]

  return (
    <div className="space-y-3">
      <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        {current ? (
          <img src={assetUrl(current.url) ?? undefined} alt={item.title} className="h-full w-full object-contain" />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-400">Chưa có ảnh</div>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={image.id}
              onClick={() => setSelected(index)}
              aria-label={`Ảnh ${index + 1}`}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${index === selected ? 'border-brand-600' : 'border-transparent'}`}
            >
              <img src={assetUrl(image.thumbnailUrl ?? image.url) ?? undefined} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function ItemInfo({ item }: { item: ItemDetail }) {
  const { user } = useAuth()
  const isOwner = user?.id === item.owner.id

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge tone="brand">{ITEM_TYPE_LABELS[item.itemType]}</Badge>
          <Badge>{CONDITION_LABELS[item.condition]}</Badge>
          {item.status !== 'AVAILABLE' && <Badge tone="amber">{STATUS_LABELS[item.status]}</Badge>}
        </div>
        <h1 className="text-xl font-bold text-slate-900">{item.title}</h1>
        <p className={`text-2xl font-bold ${item.itemType === 'SALE' ? 'text-red-600' : 'text-brand-700'}`}>
          {priceLabel(item.itemType, item.price)}
        </p>
        <dl className="space-y-1 text-sm text-slate-600">
          <div>
            <dt className="inline">Danh mục: </dt>
            <dd className="inline">{item.category.name}</dd>
          </div>
          {item.location && (
            <div>
              <dt className="inline">Khu vực: </dt>
              <dd className="inline">{item.location}</dd>
            </div>
          )}
          <div>
            <dt className="inline">Đăng: </dt>
            <dd className="inline">{timeAgo(item.createdAt)}</dd>
          </div>
        </dl>
        {/* Exchange requests and chat arrive in milestones 2-3 */}
        {!isOwner && item.status === 'AVAILABLE' && (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Hỏi người đăng ở phần bình luận bên dưới. Gửi yêu cầu trao đổi và nhắn tin sẽ có ở bản cập nhật tới.
          </p>
        )}
      </Card>

      <Card>
        <div className="flex items-center gap-3">
          <Avatar name={item.owner.fullName} url={item.owner.avatarUrl} size={48} />
          <div className="min-w-0">
            <p className="flex items-center gap-1 font-medium">
              <span className="truncate">{item.owner.fullName}</span>
              {item.owner.verified && (
                <span title="Đã xác thực email sinh viên" className="text-brand-600">
                  ✓
                </span>
              )}
            </p>
            {item.owner.university && <p className="truncate text-sm text-slate-500">{item.owner.university}</p>}
            <p className="text-sm text-amber-600">{formatRating(item.owner.reputationScore, item.owner.reviewCount)}</p>
          </div>
        </div>
        {isOwner && <p className="mt-3 text-sm text-slate-500">Đây là tin của bạn.</p>}
      </Card>
    </div>
  )
}
