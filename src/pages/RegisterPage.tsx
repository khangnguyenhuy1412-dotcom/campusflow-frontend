import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { ApiError } from '../api/client'
import { authApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { AuthCard } from '../components/AuthCard'
import { Button, ErrorBox, Field } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { passwordSchema, studentEmailSchema } from '../lib/schemas'

const schema = z
  .object({
    fullName: z.string().trim().min(1, 'Vui lòng nhập họ tên').max(100, 'Họ tên quá dài'),
    email: studentEmailSchema,
    studentId: z.string().trim().max(20, 'Mã sinh viên quá dài'),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  })
type FormValues = z.infer<typeof schema>

export function RegisterPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { studentId: '' } })

  async function onSubmit({ fullName, email, studentId, password }: FormValues) {
    setError(null)
    try {
      const auth = await authApi.register({ fullName, email, password, studentId: studentId || undefined })
      signIn(auth)
      navigate(`/verify-email?email=${encodeURIComponent(email)}`, { replace: true })
    } catch (err) {
      // Show backend field errors next to their inputs, everything else above the form
      if (err instanceof ApiError && err.fieldErrors) {
        for (const field of ['fullName', 'email', 'studentId', 'password'] as const) {
          const message = err.fieldErrors[field]
          if (message) setFieldError(field, { message })
        }
      }
      setError(errorMessage(err))
    }
  }

  return (
    <AuthCard title="Tạo tài khoản" subtitle="Dùng email sinh viên (.edu.vn) để mọi người tin tưởng bạn hơn">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {error && <ErrorBox message={error} />}
        <Field label="Họ và tên" autoComplete="name" error={errors.fullName?.message} {...register('fullName')} />
        <Field
          label="Email sinh viên"
          type="email"
          autoComplete="email"
          placeholder="ten@st.truong.edu.vn"
          error={errors.email?.message}
          {...register('email')}
        />
        <Field label="Mã sinh viên (không bắt buộc)" error={errors.studentId?.message} {...register('studentId')} />
        <Field
          label="Mật khẩu"
          type="password"
          autoComplete="new-password"
          hint="Tối thiểu 8 ký tự"
          error={errors.password?.message}
          {...register('password')}
        />
        <Field
          label="Nhập lại mật khẩu"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" loading={isSubmitting} className="w-full">
          Đăng ký
        </Button>
        <p className="text-center text-sm text-slate-600">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-medium text-brand-700 hover:underline">
            Đăng nhập
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}
