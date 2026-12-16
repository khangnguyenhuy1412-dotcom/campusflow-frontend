import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Ban, FileWarning, Flag, Headset, LayoutDashboard, ScrollText, Shapes, ShieldAlert, Undo2, Users, Wallet } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { adminApi, staffSupportApi } from '../../api/endpoints'
import { useAuth } from '../../auth/useAuth'
import { EmptyState } from '../../components/ui'
import { cn } from '../../lib/cn'
import { isAdmin, isStaff } from '../../lib/moderation'

/** /admin/*: moderators see reports and support; admins also see stats, users and the audit log. */
export function AdminLayout() {
  const { user } = useAuth()
  const admin = isAdmin(user?.roles)
  // What is waiting for the team; refreshed live by RealtimeBridge when users write or complain
  const inbox = useQuery({
    queryKey: ['moderation', 'inbox'],
    queryFn: staffSupportApi.inbox,
    enabled: isStaff(user?.roles),
    refetchInterval: 60_000,
  })
  const moneyWaiting = useQuery({ queryKey: ['admin', 'payouts', 'count'], queryFn: adminApi.payoutCount, enabled: admin, refetchInterval: 60_000 })

  if (!isStaff(user?.roles)) {
    return <EmptyState icon={<ShieldAlert size={26} />} title="Khu vực dành cho quản trị viên" description="Tài khoản của bạn không có quyền truy cập trang này." />
  }

  const links = [
    ...(admin ? [{ to: '/admin', end: true, icon: LayoutDashboard, label: 'Tổng quan' }] : []),
    { to: '/admin/reports', end: false, icon: Flag, label: 'Báo cáo vi phạm', badge: inbox.data?.openReports },
    { to: '/admin/disputes', end: false, icon: FileWarning, label: 'Khiếu nại', badge: inbox.data?.openDisputes },
    { to: '/admin/returns', end: false, icon: Undo2, label: 'Trả hàng', badge: inbox.data?.openReturnDisputes },
    { to: '/admin/support', end: false, icon: Headset, label: 'Hỗ trợ', badge: inbox.data?.ticketsAwaitingReply },
    ...(admin
      ? [
          { to: '/admin/payouts', end: false, icon: Wallet, label: 'Hàng chờ tiền', badge: moneyWaiting.data?.waiting },
          { to: '/admin/users', end: false, icon: Users, label: 'Người dùng' },
          { to: '/admin/catalog', end: false, icon: Shapes, label: 'Danh mục & trường' },
          { to: '/admin/keywords', end: false, icon: Ban, label: 'Từ khóa cấm' },
          { to: '/admin/audit', end: false, icon: ScrollText, label: 'Nhật ký' },
        ]
      : []),
  ]

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="mb-4 hidden items-center gap-2 px-2 lg:flex">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <ShieldAlert size={16} />
          </span>
          <div>
            <p className="text-sm font-bold">Quản trị</p>
            <p className="text-xs text-slate-500">{admin ? 'Quản trị viên' : 'Kiểm duyệt viên'}</p>
          </div>
        </div>
        <nav className="scrollbar-none flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5 shadow-sm lg:flex-col">
          {links.map(({ to, end, icon: Icon, label, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  isActive ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-mist',
                )
              }
            >
              <Icon size={17} />
              {label}
              {badge ? <span className="ml-auto rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white">{badge}</span> : null}
            </NavLink>
          ))}
          {/* Moderators are students who also trade; admin accounts have no marketplace to go back to */}
          {!admin && (
            <NavLink to="/" className="mt-1 hidden items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500 hover:bg-mist lg:flex">
              <ArrowLeft size={17} /> Về trang chính
            </NavLink>
          )}
        </nav>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  )
}
