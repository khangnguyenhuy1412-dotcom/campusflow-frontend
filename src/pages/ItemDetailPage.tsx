import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  ArrowUpToLine,
  Eye,
  EyeOff,
  Heart,
  MapPin,
  MessageCircle,
  Pencil,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Truck,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { assetUrl } from '../api/client'
import { aiApi, chatApi, itemsApi } from '../api/endpoints'
import type { ItemDetail } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { StudentAiInsightCard } from '../components/AiInsightCard'
import { CategoryIcon } from '../components/CategoryIcon'
import { CommentSection } from '../components/CommentSection'
import { ItemCard, ItemGrid, MissingPhoto } from '../components/ItemCard'
import { FavoriteButton } from '../components/FavoriteButton'
import { ReportButton } from '../components/ReportButton'
import { RequestModal } from '../components/RequestModal'
import { Avatar, Badge, Button, Card, ErrorBox, Skeleton } from '../components/ui'
import { fact } from '../lib/aiStatus'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { isAdmin } from '../lib/moderation'
import { StaffItemTools } from '../components/StaffTools'
import { askAssistant } from '../lib/studentAssistant'
import { CONDITION_LABELS, formatDate, formatPrice, ITEM_TYPE_LABELS, priceLabel, REQUEST_ACTION_LABELS, STATUS_LABELS, timeAgo } from '../lib/format'
import { NotFoundPage } from './NotFoundPage'

export function ItemDetailPage() {
  const id = Number(useParams().id)
  const valid = Number.isInteger(id) && id > 0
  const item = useQuery({ queryKey: ['item', id], queryFn: () => itemsApi.get(id), enabled: valid })

  if (!valid) return <NotFoundPage />
  if (item.isPending) return <DetailSkeleton />
  if (item.isError) return <ErrorBox message={errorMessage(item.error)} />

  return (
    // keyed by item: moving to another listing (e.g. from "Tin tương tự") starts with fresh forms and panels
    <div key={item.data.id} className="detail-page space-y-5 sm:space-y-7">
      <nav aria-label="Đường dẫn tin đăng" className="flex flex-wrap items-center gap-1.5 text-sm text-slate-600">
        <Link to="/" className="hover:text-slate-800">
          Trang chủ
        </Link>
        <ChevronRight size={14} />
        <Link to={`/?categoryId=${item.data.category.id}`} className="flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 font-medium text-brand-700 hover:bg-brand-100">
          <CategoryIcon name={item.data.category.iconUrl} size={14} />
          {item.data.category.name}
        </Link>
      </nav>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-10">
        <Gallery key={item.data.id} item={item.data} />
        <div className="space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start lg:max-[76rem]:top-32">
          <ActionPanel item={item.data} />
          <ItemAiPanel item={item.data} />
        </div>
        <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
          <Card className="item-description">
            <h2 className="display-title mb-3 text-3xl">Mô tả chi tiết</h2>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700">{item.data.description}</p>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-5 text-sm sm:grid-cols-3">
              <Spec label="Tình trạng" value={CONDITION_LABELS[item.data.condition]} />
              <Spec label="Danh mục" value={item.data.category.name} />
              <Spec label="Ngày đăng" value={formatDate(item.data.createdAt)} />
            </dl>
            {item.data.exchangePreference && (
              <div className="mt-5 rounded-2xl bg-brand-50 p-4 text-sm text-brand-800">
                <span className="font-semibold">Muốn đổi lấy: </span>
                {item.data.exchangePreference}
              </div>
            )}
          </Card>
        </div>
      </div>

      <div className="lg:max-w-[57%]">
        <CommentSection item={item.data} />
      </div>
      <SimilarItems item={item.data} />
    </div>
  )
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-700">{value}</dd>
    </div>
  )
}

function Gallery({ item }: { item: ItemDetail }) {
  const images = [...item.images].sort((a, b) => Number(b.primary) - Number(a.primary) || a.sortOrder - b.sortOrder)
  const [selected, setSelected] = useState(0)
  const current = images[selected]
  const viewer = useRef<HTMLDialogElement>(null)
  const go = (step: number) => setSelected((index) => (index + step + images.length) % images.length)

  return (
    <div className="space-y-3">
      <div
        className={cn('group relative overflow-hidden rounded-md', current ? 'aspect-[4/3] max-h-[36rem] bg-mist' : 'h-40 sm:h-60 lg:h-[21rem]')}
      >
        {current ? (
          <>
            <img src={assetUrl(current.url) ?? undefined} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-2xl" />
            <button className="relative block size-full cursor-zoom-in" type="button" onClick={() => viewer.current?.showModal()} aria-label={`Phóng to ảnh của ${item.title}`}>
              <img src={assetUrl(current.url) ?? undefined} alt={item.title} className="size-full object-contain" />
              <span className="absolute right-3 top-3 rounded-full bg-surface/90 p-2.5 text-ink"><Maximize2 size={17} /></span>
            </button>
            <dialog ref={viewer} className="photo-viewer" aria-label={item.title}
              onClick={(event) => { if (event.target === event.currentTarget) viewer.current?.close() }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowLeft') go(-1)
                if (event.key === 'ArrowRight') go(1)
              }}
            >
              <img src={assetUrl(current.url) ?? undefined} alt={item.title} className="max-h-[82dvh] max-w-[94vw] object-contain" />
              <button type="button" aria-label="Đóng ảnh" onClick={() => viewer.current?.close()}><X size={21} /></button>
              {images.length > 1 && (
                <>
                  <button type="button" aria-label="Xem ảnh trước" onClick={() => go(-1)}><ChevronLeft /></button>
                  <button type="button" aria-label="Xem ảnh tiếp theo" onClick={() => go(1)}><ChevronRight /></button>
                </>
              )}
            </dialog>
          </>
        ) : (
          <MissingPhoto icon={item.category.iconUrl} />
        )}
        {images.length > 1 && (
          <>
            <button
              onClick={() => go(-1)}
              aria-label="Ảnh trước"
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-surface/90 p-2 shadow-md transition hover:scale-105 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={() => go(1)}
              aria-label="Ảnh sau"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-surface/90 p-2 shadow-md transition hover:scale-105 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
            >
              <ChevronRight size={20} />
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
              {selected + 1}/{images.length}
            </span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="scrollbar-none flex gap-2 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={image.id}
              onClick={() => setSelected(index)}
              aria-label={`Ảnh ${index + 1}`}
              aria-pressed={index === selected}
              className={cn(
                'size-12 shrink-0 sm:size-20 overflow-hidden rounded-xl border-2 transition',
                index === selected ? 'border-brand-500 shadow-md' : 'border-transparent opacity-70 hover:opacity-100',
              )}
            >
              <img src={assetUrl(image.thumbnailUrl ?? image.url) ?? undefined} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function ActionPanel({ item }: { item: ItemDetail }) {
  const { user, status } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [requesting, setRequesting] = useState(false)
  const isOwner = user?.id === item.owner.id
  const admin = isAdmin(user?.roles)
  const available = item.status === 'AVAILABLE'

  const startChat = useMutation({
    mutationFn: () => chatApi.start(item.id),
    onSuccess: (conversation) => navigate(`/chat/${conversation.id}`),
    onError: (error) => toast.error(errorMessage(error)),
  })
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['item', item.id] })
    await queryClient.invalidateQueries({ queryKey: ['items'] })
    await queryClient.invalidateQueries({ queryKey: ['my-items'] })
  }
  const toggleHidden = useMutation({
    mutationFn: () => (item.status === 'HIDDEN' ? itemsApi.show(item.id) : itemsApi.hide(item.id)),
    onSuccess: async () => {
      await refresh()
      toast.success(item.status === 'HIDDEN' ? 'Tin đã hiện trở lại' : 'Đã ẩn tin khỏi trang chủ')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const bump = useMutation({
    mutationFn: () => itemsApi.bump(item.id),
    onSuccess: async () => {
      await refresh()
      toast.success('Đã đẩy tin lên đầu mục “Mới nhất”')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const remove = useMutation({
    mutationFn: () => itemsApi.remove(item.id),
    onSuccess: async () => {
      await refresh()
      toast.success('Đã xóa tin')
      navigate('/me/items', { replace: true })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  /** Anonymous users log in first; unverified users verify first. */
  function guard(action: () => void) {
    if (status !== 'authenticated') return navigate('/login', { state: { from: location.pathname } })
    if (!user?.verified) return navigate('/verify-email')
    action()
  }

  async function share() {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: item.title, url })
      else {
        await navigator.clipboard.writeText(url)
        toast.success('Đã sao chép liên kết')
      }
    } catch {
      // The user closed the share sheet
    }
  }

  return (
    <Card className="item-summary space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={item.itemType === 'SALE' ? 'brand' : item.itemType === 'GIVEAWAY' ? 'emerald' : 'amber'}>{ITEM_TYPE_LABELS[item.itemType]}</Badge>
        <Badge>{CONDITION_LABELS[item.condition]}</Badge>
        {!available && <Badge tone="rose">{STATUS_LABELS[item.status]}</Badge>}
        <button onClick={share} className="ml-auto rounded-full bg-mist p-3 text-slate-600 hover:bg-brand-50 hover:text-brand-700" aria-label="Chia sẻ">
          <Share2 size={18} />
        </button>
      </div>
      <div>
        <h1 className="text-balance break-words text-ink">{item.title}</h1>
        <p className={cn('mt-3 text-2xl font-semibold tracking-tight', item.itemType === 'SALE' ? 'text-brand-700' : 'text-deal-700')}>
          {priceLabel(item.itemType, item.price)}
        </p>
      </div>
      <div className="item-meta flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-600">
        {item.location && (
          <p className="flex items-center gap-2">
            <MapPin size={16} className="text-slate-400" /> {item.location}
          </p>
        )}
        {item.itemType !== 'EXCHANGE' && item.shippingAvailable && (
          <p className="flex items-center gap-2">
            <Truck size={16} className="text-slate-400" /> Có thể gửi ship · phí ship người nhận trả khi nhận hàng
          </p>
        )}
        {item.itemType === 'SALE' && item.prepaidOnly && (
          <p className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-slate-400" /> Chỉ nhận người thanh toán trước qua CampusFlow
          </p>
        )}
        <p className="flex items-center gap-2">
          <Clock size={16} className="text-slate-400" /> Đăng {timeAgo(item.createdAt)}
          {item.bumpedAt && new Date(item.bumpedAt).getTime() - new Date(item.createdAt).getTime() > 60_000 && (
            <span className="text-slate-400">· làm mới {timeAgo(item.bumpedAt)}</span>
          )}
        </p>
        <p className="flex items-center gap-4 text-slate-500">
          <span className="flex items-center gap-1.5" title="Lượt xem">
            <Eye size={16} className="text-slate-400" /> {item.viewCount.toLocaleString('vi-VN')} lượt xem
          </span>
          {item.favoriteCount !== null && (
            <span className="flex items-center gap-1.5" title="Số người đã lưu tin">
              <Heart size={16} className="text-slate-400" /> {item.favoriteCount} lượt lưu
            </span>
          )}
        </p>
      </div>

      <SellerCard item={item} />

      {admin ? (
        // Admin accounts only moderate; buying, chatting and saving are for students
        <StaffItemTools item={item} />
      ) : isOwner ? (
        <div className="space-y-2">
          <p className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-700">
            <Sparkles size={16} /> Đây là tin của bạn
          </p>
          <div className="grid grid-cols-3 gap-2">
            <Button variant="secondary" onClick={() => navigate(`/items/${item.id}/edit`)}>
              <Pencil size={16} /> Sửa
            </Button>
            <Button variant="secondary" loading={toggleHidden.isPending} onClick={() => toggleHidden.mutate()} disabled={item.status !== 'AVAILABLE' && item.status !== 'HIDDEN'}>
              {item.status === 'HIDDEN' ? <Eye size={16} /> : <EyeOff size={16} />}
              {item.status === 'HIDDEN' ? 'Hiện' : 'Ẩn'}
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => window.confirm('Xóa tin này? Không thể hoàn tác.') && remove.mutate()}>
              <Trash2 size={16} /> Xóa
            </Button>
          </div>
          {item.status === 'AVAILABLE' && (
            <Button variant="secondary" className="w-full" loading={bump.isPending} onClick={() => bump.mutate()}>
              <ArrowUpToLine size={16} /> Đẩy tin lên đầu (mỗi 24 giờ một lần)
            </Button>
          )}
          <Link to="/exchanges?tab=received" className="block text-center text-sm font-medium text-brand-600 hover:text-brand-800">
            Xem các yêu cầu đã nhận →
          </Link>
        </div>
      ) : available ? (
        <div className="purchase-actions">
          <Button size="lg" className="w-full" onClick={() => guard(() => setRequesting(true))}>
            {REQUEST_ACTION_LABELS[item.itemType]}
          </Button>
          <div className="flex gap-2">
            <Button size="lg" variant="secondary" aria-label="Nhắn tin" className="flex-1 max-[374px]:px-2 max-[374px]:text-sm" loading={startChat.isPending} onClick={() => guard(() => startChat.mutate())}>
              <MessageCircle size={18} /> Nhắn tin
            </Button>
            <FavoriteButton itemId={item.id} ownerId={item.owner.id} variant="button" className="h-12 max-[374px]:px-2" />
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="rounded-xl bg-slate-100 px-4 py-3 text-center text-sm text-slate-600">Món đồ này hiện không còn nhận yêu cầu.</p>
          <FavoriteButton itemId={item.id} ownerId={item.owner.id} variant="button" className="w-full" />
        </div>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-deal-50 p-3 text-xs leading-relaxed text-deal-800">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-500" />
        Hẹn gặp ở nơi công cộng trong trường, kiểm tra đồ trước khi bấm "Đã nhận được đồ" để hoàn tất giao dịch.
      </p>
      {!isOwner && !admin && (
        <div className="flex justify-end">
          <ReportButton targetType="ITEM" targetId={item.id} />
        </div>
      )}
      {/* Moderators trade like students and also get the moderation tools */}
      {!admin && <StaffItemTools item={item} />}
      {!isOwner && <RequestModal item={item} open={requesting} onClose={() => setRequesting(false)} />}
    </Card>
  )
}

function SellerCard({ item }: { item: ItemDetail }) {
  const owner = item.owner
  return (
    <Link to={`/users/${owner.id}`} className="seller-strip block">
      <Card className="flex items-center gap-3 transition">
        <Avatar name={owner.fullName} url={owner.avatarUrl} size={46} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-semibold text-slate-900">
            <span className="truncate">{owner.fullName}</span>
            {owner.verified && <ShieldCheck size={16} className="shrink-0 text-emerald-500" aria-label="Đã xác thực" />}
          </p>
          {owner.university && <p className="truncate text-sm text-slate-500">{owner.university}</p>}
          <p className="mt-1 flex items-center gap-1 text-sm">
            <Star size={14} className="fill-amber-400 text-amber-400" />
            {owner.reviewCount > 0 && owner.reputationScore !== null ? (
              <>
                <span className="font-semibold">{owner.reputationScore.toFixed(1)}</span>
                <span className="text-slate-400">({owner.reviewCount} đánh giá)</span>
              </>
            ) : (
              <span className="text-slate-400">Chưa có đánh giá</span>
            )}
          </p>
        </div>
        <ChevronRight size={20} className="text-slate-300" />
      </Card>
    </Link>
  )
}

function SimilarItems({ item }: { item: ItemDetail }) {
  // Same category, ranked by shared title words and close price
  const similar = useQuery({ queryKey: ['items', 'similar', item.id], queryFn: () => itemsApi.similar(item.id, 4) })
  const others = similar.data ?? []
  if (!others.length) return null
  return (
    <section>
      <h2 className="display-title mb-4 text-3xl">Tin tương tự</h2>
      <ItemGrid>
        {others.map((other) => (
          <ItemCard key={other.id} item={other} />
        ))}
      </ItemGrid>
    </section>
  )
}

function DetailSkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <Skeleton className="aspect-[4/3] rounded-3xl" />
      <div className="space-y-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-40" />
      </div>
    </div>
  )
}

/** "AI đánh giá an toàn" and "Hỏi AI về món này" for buyers (not on one's own listing). */
function ItemAiPanel({ item }: { item: ItemDetail }) {
  const { user } = useAuth()
  if (user?.id === item.owner.id) return null
  return (
    <StudentAiInsightCard
      title="AI đánh giá an toàn"
      description="AI xem giá so với các tin tương tự, uy tín người bán và mô tả để nhắc bạn điều cần kiểm tra."
      load={() => aiApi.itemSafety(item.id)}
      renderFacts={(facts) => <ItemSafetyFacts facts={facts} itemId={item.id} />}
    />
  )
}

function ItemSafetyFacts({ facts, itemId }: { facts: Record<string, unknown>; itemId: number }) {
  const low = fact(facts, 'priceComparison.typicalLow')
  const high = fact(facts, 'priceComparison.typicalHigh')
  return (
    <div className="space-y-1">
      <p className="font-semibold text-slate-700">Dữ kiện gốc</p>
      <ul className="list-inside list-disc space-y-0.5">
        <li>Giao dịch người nhận đã xác nhận: {String(fact(facts, 'seller.receiverConfirmedDeals') ?? 0)}</li>
        <li>
          Điểm uy tín: {fact(facts, 'seller.rating') == null ? 'chưa có' : String(fact(facts, 'seller.rating'))} ({String(fact(facts, 'seller.reviewCount') ?? 0)} đánh giá)
        </li>
        <li>Khiếu nại thua khi bán: {String(fact(facts, 'seller.complaintsLostAsSeller') ?? 0)}</li>
        {fact(facts, 'seller.newAccount') === true && <li>Tài khoản mới (dưới 14 ngày)</li>}
        {typeof low === 'number' && typeof high === 'number' && (
          <li>
            Giá thường gặp của món tương tự: {formatPrice(low)} – {formatPrice(high)}
          </li>
        )}
      </ul>
      <button onClick={() => askAssistant(`Mình đang xem tin #${itemId}. Món này có đáng mua không, cần kiểm tra gì khi nhận?`)} className="mt-1 font-medium text-brand-600 hover:text-brand-800">
        Hỏi AI về món này →
      </button>
    </div>
  )
}

