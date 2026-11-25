import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Ban, FileWarning, Flag, Headset, LayoutDashboard, ScrollText, Shapes, ShieldAlert, Users } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { moderationApi } from '../../api/endpoints'
import { useAuth } from '../../auth/useAuth'
import { EmptyState } from '../../components/ui'
import { cn } from '../../lib/cn'
import { isAdmin, isStaff } from '../../lib/moderation'

/** /admin/*: moderators see reports and support; admins also see stats, users and the audit log. */
export function AdminLayout() {
  const { user } = useAuth()
  const admin = isAdmin(user?.roles)
  const openReports = useQuery({
    queryKey: ['moderation', 'open-count'],
    queryFn: () => moderationApi.reports('OPEN', 0),
    enabled: isStaff(user?.roles),
    refetchInterval: 60_000,
  })

  if (!isStaff(user?.roles)) {
    return <EmptyState icon={<ShieldAlert size={26} />} title="Khu vực dành cho quản trị viên" description="Tài khoản của bạn không có quyền truy cập trang này." />
  }

  const links = [
    ...(admin ? [{ to: '/admin', end: true, icon: LayoutDashboard, label: 'Tổng quan' }] : []),
    { to: '/admin/reports', end: false, icon: Flag, label: 'Báo cáo vi phạm', badge: openReports.data?.totalElements },
    { to: '/admin/disputes', end: false, icon: FileWarning, label: 'Khiếu nại' },
    { to: '/admin/support', end: false, icon: Headset, label: 'Hỗ trợ' },
    ...(admin
      ? [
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
        <nav className="scrollbar-none flex gap-1 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm lg:flex-col">
          {links.map(({ to, end, icon: Icon, label, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100',
                )
              }
            >
              <Icon size={17} />
              {label}
              {badge ? <span className="ml-auto rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">{badge}</span> : null}
            </NavLink>
          ))}
          <NavLink to="/" className="mt-1 hidden items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500 hover:bg-slate-100 lg:flex">
            <ArrowLeft size={17} /> Về trang chính
          </NavLink>
        </nav>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  )
}
