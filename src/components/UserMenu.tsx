import { ArrowLeftRight, BarChart3, ChevronDown, Gift, Headset, Heart, House, LogOut, Package, Search, Settings, ShieldAlert, Trophy, UserRound, Wallet, Zap } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { CurrentUser } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { useClickOutside } from '../hooks/useClickOutside'
import { isAdmin, isStaff } from '../lib/moderation'
import { ThemeToggle } from './ThemeToggle'
import { Avatar } from './ui'

export function UserMenu({ user }: { user: CurrentUser }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useClickOutside(ref, open, close)

  // Admin accounts only manage the platform, so they get no marketplace pages
  const links = isAdmin(user.roles) ? [
    { to: '/admin', icon: ShieldAlert, label: 'Trang quản trị' },
    { to: '/', icon: House, label: 'Xem trang người dùng' },
    { to: '/settings', icon: Settings, label: 'Cài đặt tài khoản' },
  ] : [
    { to: `/users/${user.id}`, icon: UserRound, label: 'Trang cá nhân' },
    { to: '/me/items', icon: Package, label: 'Tin đăng của tôi' },
    { to: '/me/favorites', icon: Heart, label: 'Tin đã lưu' },
    { to: '/me/rewards', icon: Gift, label: 'Phần thưởng của tôi' },
    { to: '/leaderboard', icon: Trophy, label: 'Bảng xếp hạng' },
    { to: '/me/stats', icon: BarChart3, label: 'Thống kê của tôi' },
    { to: '/exchanges', icon: ArrowLeftRight, label: 'Giao dịch' },
    { to: '/urgent', icon: Zap, label: 'Cần gấp ở trường' },
    { to: '/me/wallet', icon: Wallet, label: 'Ví của tôi' },
    { to: '/me/payments', icon: Wallet, label: 'Lịch sử thanh toán' },
    { to: '/wanted?mine=1', icon: Search, label: 'Tin tìm đồ của tôi' },
    { to: '/support', icon: Headset, label: 'Hỗ trợ' },
    { to: '/settings', icon: Settings, label: 'Cài đặt tài khoản' },
    ...(isStaff(user.roles) ? [{ to: '/admin', icon: ShieldAlert, label: 'Trang quản trị' }] : []),
  ]

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 items-center gap-1.5 rounded-full p-0.5 pr-2 transition hover:bg-mist"
        aria-label="Tài khoản"
        aria-expanded={open}
      >
        <Avatar name={user.fullName} url={user.avatarUrl} size={40} className="ring-brand-100" />
        <ChevronDown size={16} className="hidden text-slate-500 sm:block" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-2 w-64 max-h-[calc(100dvh-6rem)] animate-pop-in overflow-y-auto rounded-2xl border border-slate-200 bg-surface p-1.5 shadow-xl">
          <div className="flex items-center gap-3 px-3 py-3">
            <Avatar name={user.fullName} url={user.avatarUrl} size={40} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.fullName}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <div className="my-1 h-px bg-line" />
          {links.map(({ to, icon: Icon, label }) => (
            <Link key={to} to={to} onClick={close} className="group flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-brand-50 hover:text-brand-700">
              <Icon size={17} className="text-slate-400 group-hover:text-brand-600" />
              {label}
            </Link>
          ))}
          <ThemeToggle withLabel className="sm:hidden" />
          <div className="my-1 h-px bg-line" />
          <button
            onClick={async () => {
              close()
              await logout()
              navigate('/')
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
          >
            <LogOut size={17} />
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  )
}
