import { MailCheck } from 'lucide-react'
import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { EmptyState, Spinner } from './ui'

/** Route guard: anonymous users go to login (and come back afterwards); `verified` also requires a verified email. */
export function RequireAuth({ verified = false }: { verified?: boolean }) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <Spinner />
  if (status === 'anonymous' || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  if (verified && !user.verified) {
    return (
      <EmptyState
        icon={<MailCheck size={26} />}
        title="Cần xác thực email sinh viên"
        description="Để giữ cộng đồng an toàn, chỉ tài khoản đã xác thực email .edu.vn mới dùng được tính năng này."
        action={
          <Link to="/verify-email" className="rounded-xl bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-md">
            Xác thực ngay
          </Link>
        }
      />
    )
  }
  return <Outlet />
}
