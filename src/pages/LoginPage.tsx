import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'
import { authApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { AuthCard } from '../components/AuthCard'
import { Button, ErrorBox, Field, SuccessBox } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { isAdmin } from '../lib/moderation'
import { emailSchema } from '../lib/schemas'

const schema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
})
type FormValues = z.infer<typeof schema>

/** Only same-app paths are followed after login, so a crafted link cannot redirect to another site. */
function safeRedirect(target: unknown): string {
  return typeof target === 'string' && target.startsWith('/') && !target.startsWith('//') ? target : '/'
}

export function LoginPage() {
  const { signIn, status, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { from?: string; message?: string } | null
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  // Admin accounts only manage the platform, so they land in the admin area unless a link sent them elsewhere
  const landing = (roles: string[] | undefined) => (state?.from ? safeRedirect(state.from) : isAdmin(roles) ? '/admin' : '/')

  if (status === 'authenticated') return <Navigate to={landing(user?.roles)} replace />

  async function onSubmit(values: FormValues) {
    setError(null)
    try {
      const session = await authApi.login(values.email, values.password)
      signIn(session)
      navigate(landing(session.user.roles), { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <AuthCard title="Đăng nhập" subtitle={state?.from ? 'Đăng nhập để tiếp tục việc bạn đang làm.' : 'Chào mừng bạn quay lại CampusFlow.'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {state?.message && <SuccessBox>{state.message}</SuccessBox>}
        {error && <ErrorBox message={error} />}
        <Field label="Email sinh viên" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <Field
          label="Mật khẩu"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="text-right text-sm">
          <Link to="/forgot-password" className="text-brand-700 hover:underline">
            Quên mật khẩu?
          </Link>
        </div>
        <Button type="submit" loading={isSubmitting} className="w-full">
          Đăng nhập
        </Button>
        <p className="text-center text-sm text-slate-600">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-medium text-brand-700 hover:underline">
            Đăng ký
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}
