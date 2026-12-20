import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Gift, Image as ImageIcon, MapPin, Repeat2, Tag } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { ApiError, assetUrl } from '../api/client'
import { catalogApi, itemsApi } from '../api/endpoints'
import type { ItemCondition, ItemDetail, ItemImage, ItemInput, ItemType } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { ImagePicker, type PendingImage } from '../components/ImagePicker'
import { PayoutAccountPrompt } from '../components/PayoutAccountForm'
import { Button, Card, EmptyState, ErrorBox, Field, Select, Spinner, TextArea } from '../components/ui'
import { AiSuggestButton } from '../components/AiSuggestButton'
import { PriceSuggestion } from '../components/PriceSuggestion'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { CONDITION_LABELS, ITEM_TYPE_LABELS, priceLabel } from '../lib/format'
import { NotFoundPage } from './NotFoundPage'

const TYPES: { value: ItemType; label: string; hint: string; icon: typeof Tag; tone: string }[] = [
  { value: 'SALE', label: 'Bán', hint: 'Thanh lý lấy tiền', icon: Tag, tone: 'bg-brand-600' },
  { value: 'GIVEAWAY', label: 'Cho tặng', hint: 'Miễn phí cho bạn cần', icon: Gift, tone: 'bg-deal-700' },
  { value: 'EXCHANGE', label: 'Trao đổi', hint: 'Đổi lấy món khác', icon: Repeat2, tone: 'bg-amber-500' },
]

const schema = z
  .object({
    title: z.string().trim().min(5, 'Tiêu đề tối thiểu 5 ký tự').max(200, 'Tiêu đề tối đa 200 ký tự'),
    description: z.string().trim().min(1, 'Hãy mô tả món đồ').max(5000, 'Mô tả tối đa 5000 ký tự'),
    categoryId: z.string().min(1, 'Chọn danh mục'),
    itemType: z.enum(['SALE', 'GIVEAWAY', 'EXCHANGE']),
    price: z.string(),
    condition: z.enum(['NEW', 'LIKE_NEW', 'USED', 'ACCEPTABLE']),
    exchangePreference: z.string().trim().max(255, 'Tối đa 255 ký tự'),
    location: z.string().trim().max(255, 'Tối đa 255 ký tự'),
    shippingAvailable: z.boolean(),
    prepaidOnly: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.itemType !== 'SALE') return
    const price = Number(values.price)
    if (!values.price || !Number.isInteger(price) || price <= 0 || price > 999_999_999) {
      ctx.addIssue({ code: 'custom', path: ['price'], message: 'Nhập giá bán hợp lệ (đồng, lớn hơn 0)' })
    }
  })
type FormValues = z.infer<typeof schema>

function toInput(values: FormValues): ItemInput {
  return {
    title: values.title,
    description: values.description,
    categoryId: Number(values.categoryId),
    itemType: values.itemType,
    price: values.itemType === 'SALE' ? Number(values.price) : null,
    condition: values.condition,
    exchangePreference: values.itemType === 'EXCHANGE' && values.exchangePreference ? values.exchangePreference : null,
    location: values.location || null,
    shippingAvailable: values.itemType !== 'EXCHANGE' && values.shippingAvailable,
    prepaidOnly: values.itemType === 'SALE' && values.prepaidOnly,
  }
}

function toValues(item: ItemDetail): FormValues {
  return {
    title: item.title,
    description: item.description,
    categoryId: String(item.category.id),
    itemType: item.itemType,
    price: item.itemType === 'SALE' ? String(item.price) : '',
    condition: item.condition,
    exchangePreference: item.exchangePreference ?? '',
    location: item.location ?? '',
    shippingAvailable: item.shippingAvailable,
    prepaidOnly: item.prepaidOnly,
  }
}

/** /items/new and /items/:id/edit. */
export function ItemFormPage() {
  const params = useParams()
  const editingId = params.id ? Number(params.id) : null
  const { user } = useAuth()
  const item = useQuery({ queryKey: ['item', editingId], queryFn: () => itemsApi.get(editingId!), enabled: editingId !== null })

  if (editingId !== null) {
    if (!Number.isInteger(editingId) || editingId <= 0) return <NotFoundPage />
    if (item.isPending) return <Spinner />
    if (item.isError) return <ErrorBox message={errorMessage(item.error)} />
    if (item.data.owner.id !== user?.id) {
      return <EmptyState icon={<Tag size={26} />} title="Bạn không thể sửa tin này" description="Chỉ người đăng mới sửa được tin." />
    }
    return <ItemForm key={item.data.id} item={item.data} />
  }
  return <ItemForm item={null} />
}

function ItemForm({ item }: { item: ItemDetail | null }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const categories = useQuery({ queryKey: ['categories'], queryFn: catalogApi.categories, staleTime: Infinity })
  const [images, setImages] = useState<ItemImage[]>(item?.images ?? [])
  const [pending, setPending] = useState<PendingImage[]>([])
  const [busyImageId, setBusyImageId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    control,
    handleSubmit,
    setValue,

    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: item
      ? toValues(item)
      : { title: '', description: '', categoryId: '', itemType: 'SALE', price: '', condition: 'USED', exchangePreference: '', location: '', shippingAvailable: false, prepaidOnly: false },
  })
  const itemType = useWatch({ control, name: 'itemType' })
  const categoryValue = useWatch({ control, name: 'categoryId' })
  const conditionValue = useWatch({ control, name: 'condition' })
  const titleValue = useWatch({ control, name: 'title' })
  // Read-only preview. It shares the picker’s image URLs and never uploads anything.
  const [previewPrice, previewLocation] = useWatch({ control, name: ['price', 'location'] })
  const cover = images.find((image) => image.primary) ?? images[0]
  const previewUrl = cover ? assetUrl(cover.thumbnailUrl ?? cover.url) : pending[0]?.preview
  const locked = item !== null && item.status !== 'AVAILABLE' && item.status !== 'HIDDEN'

  async function onSubmit(values: FormValues) {
    setError(null)
    if (!item && pending.length === 0) {
      setError('Thêm ít nhất một ảnh để người mua dễ hình dung món đồ.')
      return
    }
    try {
      const saved = item ? await itemsApi.update(item.id, toInput(values)) : await itemsApi.create(toInput(values))
      if (pending.length) {
        try {
          await itemsApi.uploadImages(saved.id, pending.map((image) => image.file))
        } catch (uploadError) {
          // The listing exists already; let the user fix the photos from the edit page
          toast.error(`Đã lưu tin nhưng tải ảnh thất bại: ${errorMessage(uploadError)}`)
          navigate(`/items/${saved.id}/edit`, { replace: true })
          return
        }
      }
      await queryClient.invalidateQueries({ queryKey: ['items'] })
      await queryClient.invalidateQueries({ queryKey: ['item', saved.id] })
      await queryClient.invalidateQueries({ queryKey: ['my-items'] })
      toast.success(item ? 'Đã cập nhật tin đăng' : 'Đăng tin thành công 🎉')
      navigate(`/items/${saved.id}`, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError && Object.keys(err.fieldErrors).length ? 'Một vài thông tin chưa hợp lệ, hãy kiểm tra lại.' : errorMessage(err))
    }
  }

  const removeImage = useMutation({
    mutationFn: (image: ItemImage) => {
      setBusyImageId(image.id)
      return itemsApi.deleteImage(item!.id, image.id)
    },
    onSuccess: (updated) => setImages(updated),
    onError: (err) => toast.error(errorMessage(err)),
    onSettled: () => setBusyImageId(null),
  })
  const makePrimary = useMutation({
    mutationFn: (image: ItemImage) => {
      setBusyImageId(image.id)
      return itemsApi.setPrimaryImage(item!.id, image.id)
    },
    onSuccess: (updated) => setImages(updated),
    onError: (err) => toast.error(errorMessage(err)),
    onSettled: () => setBusyImageId(null),
  })

  return (
    <div className="editor-page mx-auto max-w-6xl">
      <Link to={item ? `/items/${item.id}` : '/'} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} /> Quay lại
      </Link>
      <h1 className="text-ink">{item ? 'Sửa tin đăng' : 'Đăng tin mới'}</h1>
      <p className="mt-2 text-sm text-slate-600">Ảnh rõ ràng và mô tả trung thực giúp món đồ tìm được chủ mới nhanh hơn.</p>

      {locked && (
        <div className="mt-4">
          <ErrorBox message="Tin đang trong giao dịch hoặc đã hoàn tất nên không thể chỉnh sửa." />
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="item-editor mt-7" noValidate>
        <Card>
          <h2 className="mb-1 font-semibold">Hình ảnh</h2>
          <p className="mb-4 text-sm text-slate-500">Tối đa 5 ảnh, chụp đủ sáng và rõ các vết trầy nếu có.</p>
          <ImagePicker
            existing={images}
            pending={pending}
            onAdd={(added) => setPending((current) => [...current, ...added])}
            onRemovePending={(key) => setPending((current) => current.filter((image) => image.key !== key))}
            onRemoveExisting={item ? (image) => window.confirm('Xóa ảnh này?') && removeImage.mutate(image) : undefined}
            onMakePrimary={item ? (image) => makePrimary.mutate(image) : undefined}
            busyImageId={busyImageId}
          />
        </Card>

        <Card className="space-y-5">
          <h2>Thông tin món đồ</h2>
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Hình thức</p>
            <Controller
              control={control}
              name="itemType"
              render={({ field }) => (
                <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                  {TYPES.map(({ value, label, hint, icon: Icon, tone }) => (
                    <button
                      key={value}
                      aria-pressed={field.value === value}
                      type="button"
                      onClick={() => field.onChange(value)}
                      className={cn(
                        'flex flex-col items-center gap-2 rounded-2xl border-2 px-1 py-3 text-center transition sm:p-4',
                        field.value === value ? 'border-brand-600 bg-brand-50' : 'border-brand-100 hover:border-brand-400',
                      )}
                    >
                      <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl text-white', tone)}>
                        <Icon size={20} />
                      </span>
                      <span className="text-sm font-semibold max-[359px]:text-xs">{label}</span>
                      <span className="hidden text-xs text-slate-500 sm:block">{hint}</span>
                    </button>
                  ))}
                </div>
              )}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-700">Tiêu đề</span>
              <AiSuggestButton
                title={titleValue ?? ''}
                photo={pending[0]?.file ?? null}
                onSuggestion={(suggestion) => {
                  const options = { shouldValidate: true, shouldDirty: true }
                  setValue('title', suggestion.title, options)
                  if (suggestion.categoryId !== null) setValue('categoryId', String(suggestion.categoryId), options)
                  if (suggestion.condition) setValue('condition', suggestion.condition, options)
                  if (suggestion.description) setValue('description', suggestion.description, options)
                }}
              />
            </div>
            <Field aria-label="Tiêu đề" placeholder="VD: Giáo trình Giải tích 1 - bản 2023" error={errors.title?.message} {...register('title')} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Select label="Danh mục" error={errors.categoryId?.message} {...register('categoryId')}>
              <option value="">Chọn danh mục</option>
              {categories.data?.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            {itemType === 'SALE' ? (
              <Field
                label="Giá bán (đồng)"
                type="number"
                inputMode="numeric"
                min={1000}
                step={1000}
                placeholder="VD: 150000"
                error={errors.price?.message}
                {...register('price')}
              />
            ) : itemType === 'EXCHANGE' ? (
              <Field
                label="Muốn đổi lấy"
                placeholder="VD: Tai nghe, sách Kinh tế vi mô..."
                error={errors.exchangePreference?.message}
                {...register('exchangePreference')}
              />
            ) : (
              <div className="flex items-end">
                <p className="w-full rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">🎁 Món đồ sẽ được tặng miễn phí</p>
              </div>
            )}
          </div>

          {itemType === 'SALE' && (
            <PriceSuggestion
              categoryId={categoryValue ? Number(categoryValue) : null}
              condition={conditionValue}
              onUse={(price) => setValue('price', String(price), { shouldValidate: true, shouldDirty: true })}
            />
          )}

          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Tình trạng</p>
            <Controller
              control={control}
              name="condition"
              render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {(Object.entries(CONDITION_LABELS) as [ItemCondition, string][]).map(([value, label]) => (
                    <button
                      key={value}
                      aria-pressed={field.value === value}
                      type="button"
                      onClick={() => field.onChange(value)}
                      className={cn(
                        'rounded-full px-4 py-2 text-sm font-medium transition',
                        field.value === value ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            />
          </div>

          <TextArea
            label="Mô tả"
            rows={6}
            placeholder="Mua khi nào, đã dùng bao lâu, có lỗi gì không, kèm phụ kiện gì..."
            error={errors.description?.message}
            {...register('description')}
          />

          <Field
            label="Nơi giao nhận (không bắt buộc)"
            placeholder="VD: Cổng B ký túc xá khu A"
            hint="Nên chọn nơi công cộng trong khuôn viên trường"
            error={errors.location?.message}
            {...register('location')}
          />

          {itemType === 'GIVEAWAY' && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Giao dịch</p>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 text-sm hover:bg-mist">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" {...register('shippingAvailable')} />
                <span>
                  <span className="font-medium">Có thể gửi ship</span>
                  <span className="block text-slate-500">Người nhận ở xa nhận qua ship và tự trả phí ship cho shipper khi nhận hàng.</span>
                </span>
              </label>
            </div>
          )}

          {itemType === 'EXCHANGE' && <p className="text-xs text-slate-500">Trao đổi luôn gặp trực tiếp để hai bên xem đồ của nhau.</p>}

          {itemType === 'SALE' && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Giao dịch</p>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 text-sm hover:bg-mist">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" {...register('shippingAvailable')} />
                <span>
                  <span className="font-medium">Có thể gửi ship</span>
                  <span className="block text-slate-500">
                    Người mua ở xa thanh toán giá món đồ qua CampusFlow trước; phí ship người nhận trả cho shipper khi nhận hàng.
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 text-sm hover:bg-mist">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" {...register('prepaidOnly')} />
                <span>
                  <span className="font-medium">Chỉ nhận người thanh toán trước</span>
                  <span className="block text-slate-500">
                    Cả khi gặp trực tiếp, người mua phải thanh toán online trong 24 giờ sau khi bạn chấp nhận; không thì giao dịch tự hủy.
                    Giúp tránh người đặt rồi bỏ.
                  </span>
                </span>
              </label>
              <PayoutAccountPrompt purpose="sell" />
            </div>
          )}
        </Card>

        <aside className="listing-preview" aria-label="Xem trước tin đăng">
          <p className="section-label">Xem trước · {ITEM_TYPE_LABELS[itemType]}</p>
          <div className="preview-image">
            {previewUrl ? (
              <img src={previewUrl} alt="Ảnh bìa tin đăng" className="size-full object-contain" />
            ) : (
              <span className="flex flex-col items-center gap-2 text-sm text-slate-500">
                <ImageIcon size={35} strokeWidth={1.2} aria-hidden /> Ảnh bìa
              </span>
            )}
          </div>
          <div>
            <h2 className="line-clamp-3">{titleValue?.trim() || 'Tên món đồ'}</h2>
            <p className="mt-2 text-xl font-semibold text-brand-700">
              {itemType === 'SALE' && !(Number(previewPrice) > 0) ? 'Chưa nhập giá' : priceLabel(itemType, Number(previewPrice))}
            </p>
            <p className="mt-2 text-sm text-slate-600">{CONDITION_LABELS[conditionValue]}</p>
            {previewLocation?.trim() && <p className="mt-2 flex items-center gap-1 text-sm text-slate-600">
              <MapPin size={15} aria-hidden className="shrink-0" /> <span className="line-clamp-2">{previewLocation}</span>
            </p>}
          </div>
        </aside>

        {error && <ErrorBox message={error} />}

        <div className="editor-actions flex flex-wrap justify-end gap-3">
          <Button variant="ghost" onClick={() => navigate(-1)}>
            Hủy
          </Button>
          <Button type="submit" size="lg" loading={isSubmitting} disabled={locked}>
            {item ? 'Lưu thay đổi' : 'Đăng tin'}
          </Button>
        </div>
      </form>
    </div>
  )
}
