import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, Camera, Loader2 } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { blocksApi, followsApi, usersApi } from '../api/endpoints'
import type { CurrentUser } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { useBlockedUsers } from '../hooks/useBlockedUsers'
import { useFollowing } from '../hooks/useFollowing'
import { Avatar, Button, Card, Field, PageHeader, Spinner } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { IMAGE_ACCEPT, prepareImage } from '../lib/images'
import { passwordSchema } from '../lib/schemas'

export function SettingsPage() {
  const { user } = useAuth()
  if (!user) return null
  return (
    <div className="account-settings mx-auto max-w-6xl">
      <PageHeader title="Cài đặt tài khoản" subtitle={user.email} />
      <div className="settings-layout">
        <nav aria-label="Mục cài đặt">
          <a href="#ho-so">Hồ sơ</a>
          <a href="#mat-khau">Đổi mật khẩu</a>
          <a href="#email">Email thông báo</a>
          <a href="#theo-doi">Đang theo dõi</a>
          <a href="#da-chan">Người đã chặn</a>
        </nav>
        <div className="min-w-0 space-y-5">
          <div id="ho-so"><ProfileSection user={user} /></div>
          <div id="mat-khau"><PasswordSection /></div>
          <div id="email"><NotificationSection user={user} /></div>
          <div id="theo-doi"><FollowingSection /></div>
          <div id="da-chan"><BlockedSection /></div>
        </div>
      </div>
    </div>
  )
}

const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'Vui lòng nhập họ tên').max(100, 'Họ tên quá dài'),
  studentId: z.string().trim().max(20, 'Tối đa 20 ký tự').regex(/^[A-Za-z0-9]*$/, 'Chỉ gồm chữ và số'),
  phoneNumber: z.string().trim().regex(/^((0|\+84)\d{9})?$/, 'Số điện thoại Việt Nam không hợp lệ'),
})
type ProfileValues = z.infer<typeof profileSchema>

function ProfileSection({ user }: { user: CurrentUser }) {
  const { reloadUser } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
    reset,
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: user.fullName, studentId: user.studentId ?? '', phoneNumber: user.phoneNumber ?? '' },
  })

  const avatar = useMutation({
    mutationFn: async (file: File) => usersApi.uploadAvatar(await prepareImage(file)),
    onSuccess: async () => {
      await reloadUser()
      toast.success('Đã cập nhật ảnh đại diện')
    },
    onError: (error) => toast.error(error instanceof Error && !('status' in error) ? error.message : errorMessage(error)),
  })

  async function onSubmit(values: ProfileValues) {
    try {
      await usersApi.updateMe({ fullName: values.fullName, studentId: values.studentId || null, phoneNumber: values.phoneNumber || null })
      await reloadUser()
      reset(values)
      toast.success('Đã lưu thông tin')
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <Card className="p-6">
      <h2 className="mb-5 font-semibold">Hồ sơ</h2>
      <div className="mb-6 flex items-center gap-5">
        <div className="relative">
          <Avatar name={user.fullName} url={user.avatarUrl} size={88} />
          {avatar.isPending && (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-surface/70">
              <Loader2 className="animate-spin text-brand-600" />
            </span>
          )}
          <button
            onClick={() => fileRef.current?.click()}
            className="absolute -bottom-1 -right-1 rounded-full bg-brand-gradient p-2 text-white shadow-md ring-4 ring-white"
            aria-label="Đổi ảnh đại diện"
          >
            <Camera size={16} />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept={IMAGE_ACCEPT}
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) avatar.mutate(file)
              event.target.value = ''
            }}
          />
        </div>
        <div className="text-sm text-slate-500">
          <p className="font-medium text-slate-800">{user.university ?? 'Chưa nhận diện được trường'}</p>
          <p>Ảnh vuông, rõ mặt giúp bạn được tin tưởng hơn.</p>
        </div>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2">
          <Field label="Họ và tên" error={errors.fullName?.message} {...register('fullName')} />
        </div>
        <Field label="Mã sinh viên" error={errors.studentId?.message} {...register('studentId')} />
        <Field
          label="Số điện thoại"
          type="tel"
          placeholder="0912345678"
          hint="Chỉ chia sẻ khi bạn chấp nhận một giao dịch"
          error={errors.phoneNumber?.message}
          {...register('phoneNumber')}
        />
        <div className="flex justify-end sm:col-span-2">
          <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
            Lưu thay đổi
          </Button>
        </div>
      </form>
    </Card>
  )
}

const passwordFormSchema = z
  .object({ currentPassword: z.string().min(1, 'Nhập mật khẩu hiện tại'), newPassword: passwordSchema, confirmPassword: z.string() })
  .refine((values) => values.newPassword === values.confirmPassword, { path: ['confirmPassword'], message: 'Mật khẩu nhập lại không khớp' })
type PasswordValues = z.infer<typeof passwordFormSchema>

function PasswordSection() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordFormSchema) })

  async function onSubmit(values: PasswordValues) {
    try {
      await usersApi.changePassword(values.currentPassword, values.newPassword)
      reset({ currentPassword: '', newPassword: '', confirmPassword: '' })
      toast.success('Đã đổi mật khẩu. Các thiết bị khác sẽ phải đăng nhập lại.')
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <Card className="p-6">
      <h2 className="mb-5 font-semibold">Đổi mật khẩu</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-3" noValidate>
        <Field label="Mật khẩu hiện tại" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
        <Field label="Mật khẩu mới" type="password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
        <Field label="Nhập lại" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <div className="flex justify-end sm:col-span-3">
          <Button type="submit" variant="secondary" loading={isSubmitting}>
            Đổi mật khẩu
          </Button>
        </div>
      </form>
    </Card>
  )
}

function NotificationSection({ user }: { user: CurrentUser }) {
  const { reloadUser } = useAuth()
  const toggle = useMutation({
    mutationFn: () => usersApi.notificationSettings(!user.emailNotifications),
    onSuccess: () => reloadUser(),
    onError: (error) => toast.error(errorMessage(error)),
  })
  return (
    <Card className="flex items-center justify-between gap-4 p-6">
      <div>
        <h2 className="font-semibold">Email thông báo</h2>
        <p className="text-sm text-slate-500">Nhận email khi có yêu cầu mới, được chấp nhận hoặc có món khớp tin tìm đồ.</p>
      </div>
      <button
        role="switch"
        aria-checked={user.emailNotifications}
        onClick={() => toggle.mutate()}
        disabled={toggle.isPending}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${user.emailNotifications ? 'bg-brand-600' : 'bg-slate-300'}`}
      >
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-surface shadow transition-all ${user.emailNotifications ? 'left-6' : 'left-1'}`} />
      </button>
    </Card>
  )
}

function BlockedSection() {
  const queryClient = useQueryClient()
  const blocks = useBlockedUsers()
  const unblock = useMutation({
    mutationFn: (userId: number) => blocksApi.unblock(userId),
    onSuccess: () => {
      toast.success('Đã bỏ chặn')
      void queryClient.invalidateQueries({ queryKey: ['blocks'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <Card className="p-6">
      <h2 className="font-semibold">Người đã chặn</h2>
      <p className="mb-4 text-sm text-slate-500">Bạn và những người này không thể nhắn tin hay gửi yêu cầu giao dịch cho nhau. Họ không được thông báo khi bị chặn.</p>
      {blocks.isPending ? (
        <Spinner />
      ) : !blocks.data || blocks.data.content.length === 0 ? (
        <p className="flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
          <Ban size={16} /> Bạn chưa chặn ai.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {blocks.data.content.map((blocked) => (
            <li key={blocked.id} className="flex items-center gap-3 py-3">
              <Avatar name={blocked.fullName} url={blocked.avatarUrl} size={40} />
              <Link to={`/users/${blocked.id}`} className="min-w-0 flex-1">
                <p className="truncate font-medium hover:text-brand-600">{blocked.fullName}</p>
                {blocked.university && <p className="truncate text-xs text-slate-400">{blocked.university}</p>}
              </Link>
              <Button size="sm" variant="secondary" loading={unblock.isPending && unblock.variables === blocked.id} onClick={() => unblock.mutate(blocked.id)}>
                Bỏ chặn
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function FollowingSection() {
  const list = useQuery({ queryKey: ['following', 'list'], queryFn: followsApi.list })
  const following = useFollowing()
  return (
    <Card className="p-6">
      <h2 className="font-semibold">Người bán đang theo dõi</h2>
      <p className="mb-4 text-sm text-slate-500">Bạn nhận thông báo mỗi khi những người này đăng món mới.</p>
      {list.isPending ? (
        <Spinner />
      ) : !list.data || list.data.content.length === 0 ? (
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">Bạn chưa theo dõi ai. Bấm “Theo dõi” trên trang cá nhân của người bán.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {list.data.content.map((seller) => (
            <li key={seller.id} className="flex items-center gap-3 py-3">
              <Avatar name={seller.fullName} url={seller.avatarUrl} size={40} />
              <Link to={`/users/${seller.id}`} className="min-w-0 flex-1">
                <p className="truncate font-medium hover:text-brand-600">{seller.fullName}</p>
                {seller.university && <p className="truncate text-xs text-slate-400">{seller.university}</p>}
              </Link>
              <Button size="sm" variant="secondary" disabled={following.pending} onClick={() => following.toggle(seller.id)}>
                {following.isFollowing(seller.id) ? 'Bỏ theo dõi' : 'Theo dõi lại'}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
