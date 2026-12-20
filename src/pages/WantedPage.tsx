import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BellRing, CheckCircle2, ChevronDown, PackageSearch, Plus, Sparkles, Wallet, XCircle } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { catalogApi, wantedApi } from '../api/endpoints'
import type { WantedPost } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { assetUrl } from '../api/client'
import { CategoryIcon } from '../components/CategoryIcon'
import { ImagePicker, type PendingImage } from '../components/ImagePicker'
import { ItemCard, ItemGrid } from '../components/ItemCard'
import { Pagination } from '../components/Pagination'
import { Avatar, Badge, Button, Card, EmptyState, ErrorBox, Field, Modal, Select, Skeleton, Spinner, Tabs, TextArea } from '../components/ui'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { formatDate, formatPrice, timeAgo } from '../lib/format'
import { isAdmin } from '../lib/moderation'

type View = 'board' | 'mine'

export function WantedPage() {
  const { status, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  // Admin accounts browse wanted posts to moderate them but do not post their own
  const member = !isAdmin(user?.roles)
  const view: View = params.get('mine') && status === 'authenticated' && member ? 'mine' : 'board'
  const categoryId = Number(params.get('categoryId')) || undefined
  const page = Number(params.get('page')) || 0
  const [creating, setCreating] = useState(false)

  const categories = useQuery({ queryKey: ['categories'], queryFn: catalogApi.categories, staleTime: Infinity })
  const posts = useQuery({
    queryKey: ['wanted', view, categoryId, page],
    queryFn: () => (view === 'mine' ? wantedApi.mine(page) : wantedApi.board(categoryId, page)),
    placeholderData: keepPreviousData,
  })

  function openCreate() {
    if (status !== 'authenticated') return navigate('/login', { state: { from: location.pathname } })
    if (!user?.verified) return navigate('/verify-email')
    setCreating(true)
  }

  return (
    <div className="space-y-6">
      <section className="wanted-banner px-6 py-9 sm:px-12 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-xl">
            <h1 className="text-paper">Chưa ai bán <span className="italic text-[#f1cfac]">món bạn cần?</span></h1>
            <p className="mt-2 text-sm leading-relaxed text-white/95 sm:text-base">
              Đăng món bạn cần để mọi người trong trường biết. CampusFlow sẽ báo khi có tin khớp với từ khóa của bạn.
            </p>
          </div>
          {member && (
            <button
              onClick={openCreate}
              className="inline-flex h-12 items-center gap-2 rounded-md bg-paper px-6 text-sm font-medium text-[#251f1a] transition-colors hover:bg-[#f1cfac]"
            >
              <Plus size={18} /> Đăng tin tìm đồ
            </button>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {status === 'authenticated' && member ? (
          <Tabs<View>
            value={view}
            onChange={(value) => setParams(value === 'mine' ? { mine: '1' } : {})}
            tabs={[
              { value: 'board', label: 'Mọi người đang tìm' },
              { value: 'mine', label: 'Tin của tôi' },
            ]}
          />
        ) : (
          <h2 className="display-title text-3xl">Mọi người đang tìm</h2>
        )}
        {view === 'board' && (
          <div className="scrollbar-none flex max-w-full gap-2 overflow-x-auto p-1 sm:flex-wrap">
            <CategoryChip active={!categoryId} label="Tất cả" onClick={() => setParams({})} />
            {categories.data?.map((category) => (
              <CategoryChip
                key={category.id}
                active={categoryId === category.id}
                label={category.name}
                icon={category.iconUrl}
                onClick={() => setParams({ categoryId: String(category.id) })}
              />
            ))}
          </div>
        )}
      </div>

      {posts.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-44" />
          ))}
        </div>
      ) : posts.isError ? (
        <ErrorBox message={errorMessage(posts.error)} />
      ) : posts.data.content.length === 0 ? (
        <EmptyState
          icon={<PackageSearch size={26} />}
          title={view === 'mine' ? 'Bạn chưa đăng tin tìm đồ nào' : 'Chưa có ai đăng tin tìm đồ'}
          description="Hãy là người đầu tiên: mô tả món bạn cần, hệ thống sẽ báo khi có tin phù hợp."
          action={
            member ? (
              <Button variant="soft" onClick={openCreate}>
                <Plus size={16} /> Đăng tin tìm đồ
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {posts.data.content.map((post) => (
              <WantedCard key={post.id} post={post} mine={post.user.id === user?.id} />
            ))}
          </div>
          <Pagination
            page={posts.data.page}
            totalPages={posts.data.totalPages}
            onChange={(next) => {
              const nextParams = new URLSearchParams(params)
              if (next) nextParams.set('page', String(next))
              else nextParams.delete('page')
              setParams(nextParams)
            }}
          />
        </>
      )}

      <WantedFormModal open={creating} onClose={() => setCreating(false)} />
    </div>
  )
}

function CategoryChip({ active, label, icon, onClick }: { active: boolean; label: string; icon?: string | null; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex min-h-11 shrink-0 items-center gap-2 rounded-md px-3.5 py-2 text-[13px] font-medium transition',
        active ? 'bg-ink text-canvas' : 'bg-surface text-ink ring-1 ring-line hover:ring-brand-300',
      )}
    >
      {icon !== undefined && <CategoryIcon name={icon} size={14} />}
      {label}
    </button>
  )
}

function WantedCard({ post, mine }: { post: WantedPost; mine: boolean }) {
  const queryClient = useQueryClient()
  const [showMatches, setShowMatches] = useState(false)
  const matches = useQuery({ queryKey: ['wanted-matches', post.id], queryFn: () => wantedApi.matches(post.id), enabled: mine && showMatches })
  const close = useMutation({
    mutationFn: (fulfilled: boolean) => wantedApi.close(post.id, fulfilled),
    onSuccess: () => {
      toast.success('Đã đóng tin tìm đồ')
      void queryClient.invalidateQueries({ queryKey: ['wanted'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const keywords = post.keywords.split(/[,;]/).map((word) => word.trim()).filter(Boolean)

  return (
    <Card className={cn('wanted-card flex flex-col gap-3 transition hover:border-brand-300', showMatches && 'md:col-span-2 xl:col-span-3')}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={post.user.fullName} url={post.user.avatarUrl} size={40} />
          <div className="min-w-0">
            <Link to={`/users/${post.user.id}`} className="block truncate text-sm font-semibold hover:underline">
              {post.user.fullName}
            </Link>
            <p className="truncate text-xs text-slate-500">
              {post.user.university ?? 'Sinh viên'} · {timeAgo(post.createdAt)}
            </p>
          </div>
        </div>
        {post.status === 'ACTIVE' ? (
          <Badge tone="emerald">Đang tìm</Badge>
        ) : (
          <Badge tone="slate">{post.status === 'FULFILLED' ? 'Đã tìm được' : 'Đã đóng'}</Badge>
        )}
      </div>
      <div>
        <h3 className="font-semibold text-slate-900">{post.title}</h3>
        {post.description && <p className="mt-1 line-clamp-3 text-sm text-slate-600">{post.description}</p>}
      </div>
      {post.images.length > 0 && (
        <div className="flex gap-2">
          {post.images.map((image) => (
            <a
              key={image.id}
              href={assetUrl(image.url) ?? undefined}
              target="_blank"
              rel="noreferrer"
              className="h-20 w-20 overflow-hidden rounded-xl border border-line bg-slate-100 transition hover:opacity-90"
            >
              <img src={assetUrl(image.thumbnailUrl ?? image.url) ?? undefined} alt="Ảnh minh họa món cần tìm" className="h-full w-full object-cover" loading="lazy" />
            </a>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {keywords.map((word) => (
          <Link key={word} to={`/?keyword=${encodeURIComponent(word)}`} className="rounded-lg bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 hover:bg-brand-100">
            #{word}
          </Link>
        ))}
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-xs text-slate-500">
        {post.category && (
          <span className="flex items-center gap-1">
            <CategoryIcon name={post.category.iconUrl} size={14} /> {post.category.name}
          </span>
        )}
        <span className="flex items-center gap-1">
          <Wallet size={14} /> {post.maxPrice ? `Tối đa ${formatPrice(post.maxPrice)}` : 'Giá thỏa thuận'}
        </span>
        {post.status === 'ACTIVE' && <span>Hết hạn {formatDate(post.expiresAt)}</span>}
      </div>
      {mine && post.status === 'ACTIVE' && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="soft" onClick={() => setShowMatches((value) => !value)}>
            <Sparkles size={14} /> Món phù hợp <ChevronDown size={14} className={cn('transition', showMatches && 'rotate-180')} />
          </Button>
          <Button size="sm" variant="ghost" loading={close.isPending} onClick={() => close.mutate(true)}>
            <CheckCircle2 size={14} /> Đã tìm được
          </Button>
          <Button size="sm" variant="ghost" onClick={() => window.confirm('Đóng tin tìm đồ này?') && close.mutate(false)}>
            <XCircle size={14} /> Đóng
          </Button>
        </div>
      )}
      {showMatches &&
        (matches.isPending ? (
          <Spinner />
        ) : matches.data?.length ? (
          <ItemGrid className="mt-2">
            {matches.data.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </ItemGrid>
        ) : (
          <p className="flex items-center gap-2 rounded-xl bg-mist p-3 text-sm text-slate-500">
            <BellRing size={16} /> Chưa có món khớp. Bạn sẽ được thông báo ngay khi có.
          </p>
        ))}
    </Card>
  )
}

const wantedSchema = z.object({
  title: z.string().trim().min(3, 'Tối thiểu 3 ký tự').max(150, 'Tối đa 150 ký tự'),
  keywords: z.string().trim().min(1, 'Nhập ít nhất một từ khóa').max(200, 'Tối đa 200 ký tự'),
  description: z.string().trim().max(1000, 'Tối đa 1000 ký tự'),
  categoryId: z.string(),
  maxPrice: z.string().refine((value) => !value || (Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 999_999_999), 'Giá không hợp lệ'),
  sameUniversityOnly: z.boolean(),
})
type WantedValues = z.infer<typeof wantedSchema>

function WantedFormModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const categories = useQuery({ queryKey: ['categories'], queryFn: catalogApi.categories, staleTime: Infinity })
  const [photos, setPhotos] = useState<PendingImage[]>([])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<WantedValues>({
    resolver: zodResolver(wantedSchema),
    defaultValues: { title: '', keywords: '', description: '', categoryId: '', maxPrice: '', sameUniversityOnly: false },
  })

  async function onSubmit(values: WantedValues) {
    try {
      const created = await wantedApi.create({
        title: values.title,
        keywords: values.keywords,
        description: values.description || null,
        categoryId: values.categoryId ? Number(values.categoryId) : null,
        maxPrice: values.maxPrice ? Number(values.maxPrice) : null,
        sameUniversityOnly: values.sameUniversityOnly,
      })
      if (photos.length) {
        // The post is saved already; a failed upload only loses the photos
        await wantedApi.uploadImages(created.id, photos.map((photo) => photo.file)).catch((error) => toast.error(`Không tải được ảnh: ${errorMessage(error)}`))
      }
      toast.success('Đã đăng! Bạn sẽ được báo khi có món phù hợp.')
      reset()
      setPhotos([])
      onClose()
      await queryClient.invalidateQueries({ queryKey: ['wanted'] })
      navigate('/wanted?mine=1')
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Đăng tin tìm đồ" size="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Bạn đang tìm gì?" placeholder="VD: Giáo trình Kinh tế vi mô bản mới" error={errors.title?.message} {...register('title')} />
        <Field
          label="Từ khóa"
          placeholder="VD: kinh tế vi mô, giáo trình, NEU"
          hint="Phân cách bằng dấu phẩy. Hệ thống tìm món có đủ các từ khóa trong tiêu đề hoặc mô tả, cả tin đã có trên sàn lẫn tin đăng sau, ở mọi danh mục."
          error={errors.keywords?.message}
          {...register('keywords')}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Danh mục" {...register('categoryId')}>
            <option value="">Bất kỳ</option>
            {categories.data?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <Field label="Giá tối đa (đồng)" type="number" min={0} step={10000} placeholder="Không giới hạn" error={errors.maxPrice?.message} {...register('maxPrice')} />
        </div>
        <TextArea label="Mô tả thêm" rows={3} placeholder="Phiên bản, tình trạng mong muốn, thời gian cần..." error={errors.description?.message} {...register('description')} />
        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">Ảnh minh họa (không bắt buộc)</p>
          <ImagePicker
            existing={[]}
            pending={photos}
            max={3}
            hint="Tối đa 3 ảnh, vd: bìa giáo trình, mẫu đồ bạn cần. Hỗ trợ cả ảnh HEIC từ iPhone."
            onAdd={(added) => setPhotos((current) => [...current, ...added])}
            onRemovePending={(key) => setPhotos((current) => current.filter((photo) => photo.key !== key))}
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 accent-brand-600" {...register('sameUniversityOnly')} />
          Chỉ báo các món từ bạn cùng trường
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Đăng tin
          </Button>
        </div>
      </form>
    </Modal>
  )
}
