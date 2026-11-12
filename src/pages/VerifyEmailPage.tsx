import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { ApiError } from '../api/client'
import { authApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { AuthCard } from '../components/AuthCard'
import { Button, ErrorBox, Field, SuccessBox } from '../components/ui'
import { useCooldown } from '../hooks/useCooldown'
import { errorMessage } from '../lib/errors'
import { codeSchema, emailSchema } from '../lib/schemas'

const RESEND_COOLDOWN_SECONDS = 60

const schema = z.object({ email: emailSchema, code: codeSchema })
type FormValues = z.infer<typeof schema>

export function VerifyEmailPage() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const cooldown = useCooldown()
  const {
    register,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: params.get('email') ?? user?.email ?? '', code: '' },
  })

  if (user?.verified) return <Navigate to="/" replace />

  async function onSubmit(values: FormValues) {
    setError(null)
    try {
      signIn(await authApi.verifyEmail(values.email, values.code))
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function resend() {
    if (!(await trigger('email'))) return
    setError(null)
    setNotice(null)
    try {
      await authApi.resendVerification(getValues('email'))
      setNotice('Đã gửi mã mới, hãy kiểm tra hộp thư (cả mục spam).')
      cooldown.start(RESEND_COOLDOWN_SECONDS)
    } catch (err) {
      setError(errorMessage(err))
      if (err instanceof ApiError && err.retryAfter) cooldown.start(err.retryAfter)
    }
  }

  return (
    <AuthCard title="Xác thực email" subtitle="Nhập mã 6 số chúng tôi vừa gửi tới email sinh viên của bạn">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {notice && <SuccessBox>{notice}</SuccessBox>}
        {error && <ErrorBox message={error} />}
        <Field label="Email sinh viên" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <Field
          label="Mã xác thực"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="123456"
          error={errors.code?.message}
          {...register('code')}
        />
        <Button type="submit" loading={isSubmitting} className="w-full">
          Xác thực
        </Button>
        <Button type="button" variant="ghost" className="w-full" onClick={resend} disabled={cooldown.seconds > 0}>
          {cooldown.seconds > 0 ? `Gửi lại mã sau ${cooldown.seconds}s` : 'Gửi lại mã'}
        </Button>
      </form>
    </AuthCard>
  )
}
