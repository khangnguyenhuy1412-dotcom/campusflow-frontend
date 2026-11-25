import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { GraduationCap, MapPin, Pencil, Plus, Shapes, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { adminCatalogApi, catalogApi, meetupsApi } from '../../api/endpoints'
import type { Category, University } from '../../api/types'
import { CategoryIcon } from '../../components/CategoryIcon'
import { Button, Card, EmptyState, ErrorBox, Field, Modal, PageHeader, Select, Skeleton, Tabs, TextArea } from '../../components/ui'
import { CATEGORY_ICON_NAMES } from '../../lib/categoryIcons'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/errors'
import { slugify } from '../../lib/slug'

type Tab = 'categories' | 'universities' | 'spots'

/** /admin/catalog: the category list and the universities whose email domains may register. */
export function AdminCatalogPage() {
  const [tab, setTab] = useState<Tab>('categories')
  return (
    <div>
      <PageHeader title="Danh mục & trường" subtitle="Quản lý danh mục đồ dùng và các trường được phép đăng ký bằng email sinh viên." />
      <div className="mb-5">
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'categories', label: 'Danh mục' },
            { value: 'universities', label: 'Trường đại học' },
            { value: 'spots', label: 'Điểm hẹn' },
          ]}
        />
      </div>
      {tab === 'categories' ? <CategoriesSection /> : tab === 'universities' ? <UniversitiesSection /> : <SpotsSection />}
    </div>
  )
}

// ------------------------------------------------------------------ categories

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Nhập tên danh mục').max(100, 'Tối đa 100 ký tự'),
  slug: z
    .string()
    .trim()
    .min(1, 'Nhập đường dẫn')
    .max(100, 'Tối đa 100 ký tự')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Chỉ chữ thường không dấu, số và dấu gạch ngang, vd: do-dien-tu'),
  description: z.string().trim().max(1000, 'Tối đa 1000 ký tự'),
  iconUrl: z.string(),
})
type CategoryValues = z.infer<typeof categorySchema>

function CategoriesSection() {
  const queryClient = useQueryClient()
  const categories = useQuery({ queryKey: ['categories'], queryFn: catalogApi.categories, staleTime: Infinity })
  const [editing, setEditing] = useState<Category | 'new' | null>(null)

  const remove = useMutation({
    mutationFn: (id: number) => adminCatalogApi.deleteCategory(id),
    onSuccess: () => {
      toast.success('Đã xóa danh mục')
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing('new')}>
          <Plus size={16} /> Thêm danh mục
        </Button>
      </div>
      {categories.isPending ? (
        <Skeleton className="h-48" />
      ) : categories.isError ? (
        <ErrorBox message={errorMessage(categories.error)} />
      ) : categories.data.length === 0 ? (
        <EmptyState icon={<Shapes size={26} />} title="Chưa có danh mục" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {categories.data.map((category) => (
            <Card key={category.id} className="flex items-start gap-3 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <CategoryIcon name={category.iconUrl} size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{category.name}</p>
                <p className="text-xs text-slate-400">/{category.slug}</p>
                {category.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{category.description}</p>}
              </div>
              <div className="flex shrink-0 gap-1">
                <button onClick={() => setEditing(category)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={`Sửa ${category.name}`}>
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => window.confirm(`Xóa danh mục "${category.name}"?`) && remove.mutate(category.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label={`Xóa ${category.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {editing && <CategoryForm category={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function CategoryForm({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const form = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? '',
      slug: category?.slug ?? '',
      description: category?.description ?? '',
      iconUrl: category?.iconUrl ?? 'package',
    },
  })
  const icon = useWatch({ control: form.control, name: 'iconUrl' })
  const save = useMutation({
    mutationFn: (values: CategoryValues) => {
      const body = { ...values, description: values.description || null, iconUrl: values.iconUrl || null }
      return category ? adminCatalogApi.updateCategory(category.id, body) : adminCatalogApi.createCategory(body)
    },
    onSuccess: () => {
      toast.success(category ? 'Đã cập nhật danh mục' : 'Đã thêm danh mục')
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
      onClose()
    },
  })

  return (
    <Modal open onClose={onClose} title={category ? 'Sửa danh mục' : 'Thêm danh mục'}>
      <form onSubmit={form.handleSubmit((values) => save.mutate(values))} className="space-y-4">
        {save.isError && <ErrorBox message={errorMessage(save.error)} />}
        <Field
          label="Tên danh mục"
          error={form.formState.errors.name?.message}
          {...form.register('name', {
            onChange: (event) => {
              if (!category && !form.getFieldState('slug').isDirty) form.setValue('slug', slugify(event.target.value))
            },
          })}
        />
        <Field label="Đường dẫn (slug)" hint="Dùng trong URL, vd: giao-trinh" error={form.formState.errors.slug?.message} {...form.register('slug')} />
        <TextArea label="Mô tả" rows={2} error={form.formState.errors.description?.message} {...form.register('description')} />
        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">Biểu tượng</p>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_ICON_NAMES.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => form.setValue('iconUrl', name)}
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-xl border-2 transition',
                  icon === name ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-slate-200 text-slate-500 hover:border-slate-300',
                )}
                aria-label={name}
                title={name}
              >
                <CategoryIcon name={name} size={18} />
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" loading={save.isPending}>
            Lưu
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ------------------------------------------------------------------ universities

const universitySchema = z.object({
  name: z.string().trim().min(1, 'Nhập tên trường').max(200, 'Tối đa 200 ký tự'),
  shortName: z.string().trim().min(1, 'Nhập tên viết tắt').max(30, 'Tối đa 30 ký tự'),
  emailDomain: z
    .string()
    .trim()
    .toLowerCase()
    .max(100, 'Tối đa 100 ký tự')
    .regex(/^([a-z0-9-]+\.)+[a-z]{2,}$/, 'Tên miền không hợp lệ, vd: hcmus.edu.vn')
    .refine((domain) => domain.endsWith('.edu.vn'), 'Chỉ chấp nhận tên miền .edu.vn'),
})
type UniversityValues = z.infer<typeof universitySchema>

function UniversitiesSection() {
  const queryClient = useQueryClient()
  const universities = useQuery({ queryKey: ['universities'], queryFn: catalogApi.universities })
  const [editing, setEditing] = useState<University | 'new' | null>(null)

  const remove = useMutation({
    mutationFn: (id: number) => adminCatalogApi.deleteUniversity(id),
    onSuccess: () => {
      toast.success('Đã xóa trường')
      void queryClient.invalidateQueries({ queryKey: ['universities'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">Sinh viên chỉ đăng ký được khi email thuộc một trong các tên miền dưới đây (kể cả tên miền con, vd: student.hcmus.edu.vn).</p>
        <Button onClick={() => setEditing('new')}>
          <Plus size={16} /> Thêm trường
        </Button>
      </div>
      {universities.isPending ? (
        <Skeleton className="h-48" />
      ) : universities.isError ? (
        <ErrorBox message={errorMessage(universities.error)} />
      ) : universities.data.length === 0 ? (
        <EmptyState icon={<GraduationCap size={26} />} title="Chưa có trường nào" />
      ) : (
        <Card className="divide-y divide-slate-100 overflow-hidden">
          {universities.data.map((university) => (
            <div key={university.id} className="flex items-center gap-3 px-4 py-3">
              <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">{university.shortName}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{university.name}</p>
                <p className="text-xs text-slate-400">@{university.emailDomain}</p>
              </div>
              <button onClick={() => setEditing(university)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={`Sửa ${university.shortName}`}>
                <Pencil size={16} />
              </button>
              <button
                onClick={() => window.confirm(`Xóa trường "${university.name}"? Sinh viên đã đăng ký vẫn giữ tài khoản nhưng sẽ không còn gắn với trường này.`) && remove.mutate(university.id)}
                className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label={`Xóa ${university.shortName}`}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </Card>
      )}
      {editing && <UniversityForm university={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function UniversityForm({ university, onClose }: { university: University | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const form = useForm<UniversityValues>({
    resolver: zodResolver(universitySchema),
    defaultValues: { name: university?.name ?? '', shortName: university?.shortName ?? '', emailDomain: university?.emailDomain ?? '' },
  })
  const save = useMutation({
    mutationFn: (values: UniversityValues) =>
      university ? adminCatalogApi.updateUniversity(university.id, values) : adminCatalogApi.createUniversity(values),
    onSuccess: () => {
      toast.success(university ? 'Đã cập nhật trường' : 'Đã thêm trường')
      void queryClient.invalidateQueries({ queryKey: ['universities'] })
      onClose()
    },
  })

  return (
    <Modal open onClose={onClose} title={university ? 'Sửa thông tin trường' : 'Thêm trường'}>
      <form onSubmit={form.handleSubmit((values) => save.mutate(values))} className="space-y-4">
        {save.isError && <ErrorBox message={errorMessage(save.error)} />}
        <Field label="Tên trường" placeholder="Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM" error={form.formState.errors.name?.message} {...form.register('name')} />
        <Field label="Tên viết tắt" placeholder="HCMUS" error={form.formState.errors.shortName?.message} {...form.register('shortName')} />
        <Field label="Tên miền email" placeholder="hcmus.edu.vn" error={form.formState.errors.emailDomain?.message} {...form.register('emailDomain')} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" loading={save.isPending}>
            Lưu
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ------------------------------------------------------------------ meetup spots

function SpotsSection() {
  const queryClient = useQueryClient()
  const spots = useQuery({ queryKey: ['admin', 'meetup-spots'], queryFn: meetupsApi.allSpots })
  const universities = useQuery({ queryKey: ['universities'], queryFn: catalogApi.universities })
  const [universityId, setUniversityId] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['admin', 'meetup-spots'] })
  const add = useMutation({
    mutationFn: () => meetupsApi.addSpot({ universityId: Number(universityId), name: name.trim(), description: description.trim() || null }),
    onSuccess: () => {
      toast.success('Đã thêm điểm hẹn')
      setName('')
      setDescription('')
      refresh()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const remove = useMutation({
    mutationFn: (id: number) => meetupsApi.removeSpot(id),
    onSuccess: refresh,
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <p className="mb-3 text-sm text-slate-500">Những nơi công cộng, quen thuộc trong khuôn viên trường để sinh viên chọn khi hẹn bàn giao.</p>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (universityId && name.trim()) add.mutate()
          }}
          className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto] md:items-end"
        >
          <Select label="Trường" value={universityId} onChange={(event) => setUniversityId(event.target.value)}>
            <option value="">Chọn trường</option>
            {universities.data?.map((university) => (
              <option key={university.id} value={university.id}>
                {university.shortName}
              </option>
            ))}
          </Select>
          <Field label="Tên điểm hẹn" maxLength={150} placeholder="VD: Thư viện tầng trệt" value={name} onChange={(event) => setName(event.target.value)} />
          <Field label="Mô tả (không bắt buộc)" maxLength={300} placeholder="VD: Sảnh trước quầy mượn trả" value={description} onChange={(event) => setDescription(event.target.value)} />
          <Button type="submit" loading={add.isPending} disabled={!universityId || !name.trim()}>
            <Plus size={16} /> Thêm
          </Button>
        </form>
      </Card>
      {spots.isPending ? (
        <Skeleton className="h-40" />
      ) : spots.isError ? (
        <ErrorBox message={errorMessage(spots.error)} />
      ) : spots.data.length === 0 ? (
        <EmptyState icon={<MapPin size={26} />} title="Chưa có điểm hẹn nào" />
      ) : (
        <Card className="divide-y divide-slate-100 overflow-hidden">
          {spots.data.map((spot) => (
            <div key={spot.id} className="flex items-center gap-3 px-4 py-3">
              <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-xs font-bold text-sky-700">{spot.universityShortName}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{spot.name}</p>
                {spot.description && <p className="truncate text-xs text-slate-400">{spot.description}</p>}
              </div>
              <button
                onClick={() => window.confirm(`Xóa điểm hẹn "${spot.name}"?`) && remove.mutate(spot.id)}
                className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label={`Xóa ${spot.name}`}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}
