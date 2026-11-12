import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { authApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { AuthCard } from '../components/AuthCard'
import { Button, ErrorBox, Field } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { codeSchema, emailSchema, passwordSchema } from '../lib/schemas'

const schema = z
  .object({
    email: emailSchema,
    code: codeSchema,
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  })
type FormValues = z.infer<typeof schema>

export function ResetPasswordPage() {
  const { status, logout } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: params.get('email') ?? '', code: '' },
  })

  async function onSubmit({ email, code, newPassword }: FormValues) {
    setError(null)
    try {
      await authApi.resetPassword(email, code, newPassword)
      // A reset revokes every session on the server, so drop the local one as well
      if (status === 'authenticated') await logout()
      navigate('/login', { replace: true, state: { message: 'Đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới.' } })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <AuthCard title="Đặt lại mật khẩu" subtitle="Nhập mã 6 số trong email và mật khẩu mới">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {error && <ErrorBox message={error} />}
        <Field label="Email sinh viên" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <Field
          label="Mã đặt lại"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          error={errors.code?.message}
          {...register('code')}
        />
        <Field
          label="Mật khẩu mới"
          type="password"
          autoComplete="new-password"
          hint="Tối thiểu 8 ký tự"
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <Field
          label="Nhập lại mật khẩu mới"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" loading={isSubmitting} className="w-full">
          Đổi mật khẩu
        </Button>
        <p className="text-center text-sm">
          <Link to="/forgot-password" className="text-brand-700 hover:underline">
            Chưa nhận được mã? Gửi lại
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}
