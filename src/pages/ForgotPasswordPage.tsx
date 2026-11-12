import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { authApi } from '../api/endpoints'
import { AuthCard } from '../components/AuthCard'
import { Button, ErrorBox, Field } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { emailSchema } from '../lib/schemas'

const schema = z.object({ email: emailSchema })
type FormValues = z.infer<typeof schema>

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit({ email }: FormValues) {
    setError(null)
    try {
      // The backend answers the same whether or not the email exists, so accounts cannot be probed
      await authApi.forgotPassword(email)
      navigate(`/reset-password?email=${encodeURIComponent(email)}`)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <AuthCard title="Quên mật khẩu" subtitle="Chúng tôi sẽ gửi mã đặt lại mật khẩu tới email của bạn">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {error && <ErrorBox message={error} />}
        <Field label="Email sinh viên" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <Button type="submit" loading={isSubmitting} className="w-full">
          Gửi mã
        </Button>
        <p className="text-center text-sm">
          <Link to="/login" className="text-brand-700 hover:underline">
            Quay lại đăng nhập
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}
