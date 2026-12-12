import { useQuery } from '@tanstack/react-query'
import { Compass, FileWarning, Headset, MessageCircle, Plus, Search, ShieldAlert, Sparkles, UserRound, Zap } from 'lucide-react'
import { Suspense, useState, type FormEvent } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { chatApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { AdminHelpBubble, HelpBubble } from './HelpBubble'
import { NotificationBell } from './NotificationBell'
import { UserMenu } from './UserMenu'
import { cn } from '../lib/cn'
import { isAdmin } from '../lib/moderation'
import { Spinner } from './ui'

/** Pages an admin account may open: the admin area, account settings and read-only public pages. */
const ADMIN_ALLOWED_PATHS = [/^\/admin(\/|$)/, /^\/settings$/, /^\/items\/\d+$/, /^\/users\/\d+$/]

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="flex shrink-0 items-center gap-2">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-block-sm">
        <Sparkles size={18} />
      </span>
      <span className="hidden font-display text-xl font-extrabold text-ink sm:block">
        Campus<span className="text-gradient">Flow</span>
      </span>
    </Link>
  )
}

function ChatLink() {
  const unread = useQuery({ queryKey: ['chat-unread'], queryFn: chatApi.unreadCount, refetchInterval: 60_000 })
  const count = unread.data?.unread ?? 0
  return (
    <Link to="/chat" className="relative flex h-11 w-11 items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700" aria-label="Tin nhắn">
      <MessageCircle size={20} />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}

const NAV_LINK = ({ isActive }: { isActive: boolean }) =>
  cn('flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors', isActive ? 'bg-brand-600 text-white' : 'text-slate-700 hover:bg-brand-50 hover:text-brand-800')

export function Layout() {
  const { user, status } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const urlKeyword = location.pathname === '/' ? (params.get('keyword') ?? '') : ''
  const [keyword, setKeyword] = useState(urlKeyword)
  const [syncedKeyword, setSyncedKeyword] = useState(urlKeyword)
  // Keep the box in sync when the URL changes elsewhere (back button, "clear filters")
  if (urlKeyword !== syncedKeyword) {
    setSyncedKeyword(urlKeyword)
    setKeyword(urlKeyword)
  }

  function search(event: FormEvent) {
    event.preventDefault()
    navigate(keyword.trim() ? `/?keyword=${encodeURIComponent(keyword.trim())}` : '/')
  }

  const isStaff = user?.roles.some((role) => role === 'ROLE_ADMIN' || role === 'ROLE_MODERATOR')
  // Admins manage the platform and do not trade, so they get no posting, deals or chat
  const admin = isAdmin(user?.roles)
  const member = status === 'authenticated' && !admin
  // Admins only see the admin area; public listing and profile pages stay readable (opened from reports)
  if (admin && !ADMIN_ALLOWED_PATHS.some((pattern) => pattern.test(location.pathname))) {
    return <Navigate to="/admin" replace />
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b-2 border-brand-100 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-5">
          <Logo to={admin ? '/admin' : '/'} />
          {!admin && (
          <nav className="hidden items-center gap-1 lg:flex">
            <NavLink to="/" end className={NAV_LINK}>
              Khám phá
            </NavLink>
            <NavLink to="/wanted" className={NAV_LINK}>
              Tìm đồ
            </NavLink>
            {member && (
              <NavLink to="/exchanges" className={NAV_LINK}>
                Giao dịch
              </NavLink>
            )}
            {member && (
              <NavLink to="/urgent" className={NAV_LINK}>
                <Zap size={16} aria-hidden /> Cần gấp
              </NavLink>
            )}
          </nav>
          )}
          {admin ? (
            <p className="flex-1 truncate text-sm font-semibold text-slate-500">Trang quản trị</p>
          ) : (
          <form onSubmit={search} className="relative flex-1" role="search">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-500" aria-hidden />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Tìm giáo trình, laptop, xe đạp..."
              aria-label="Tìm kiếm"
              className="h-11 w-full rounded-xl border-2 border-brand-100 bg-canvas pl-10 pr-4 text-[15px] outline-none transition-colors placeholder:text-slate-500 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/15"
            />
          </form>
          )}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {status === 'authenticated' && user ? (
              <>
                {isStaff && !admin && (
                  <Link to="/admin" title="Trang quản trị" className="hidden h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800 transition-colors hover:bg-amber-200 md:flex">
                    <ShieldAlert size={18} />
                  </Link>
                )}
                {!admin && <ChatLink />}
                <NotificationBell />
                {admin ? (
                  <Link
                    to="/admin"
                    className="hidden h-11 items-center gap-1.5 rounded-xl bg-amber-400 px-4 text-sm font-bold text-amber-950 shadow-[0_3px_0_0_#b45309] transition-colors hover:bg-amber-300 md:inline-flex"
                  >
                    <ShieldAlert size={18} /> Quản trị
                  </Link>
                ) : (
                  <Link
                    to="/items/new"
                    className="hidden h-11 items-center gap-1.5 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white shadow-block-sm transition-colors hover:bg-brand-700 active:translate-y-[3px] active:shadow-none md:inline-flex"
                  >
                    <Plus size={18} /> Đăng tin
                  </Link>
                )}
                <UserMenu user={user} />
              </>
            ) : status === 'anonymous' ? (
              <>
                <Link to="/login" className="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-800">
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="hidden min-h-11 items-center rounded-xl bg-brand-600 px-4 text-sm font-bold text-white shadow-block-sm hover:bg-brand-700 sm:flex"
                >
                  Đăng ký
                </Link>
              </>
            ) : null}
          </div>
        </div>
        {admin && !location.pathname.startsWith('/admin') && (
          <div className="border-t border-amber-100 bg-amber-50/90 px-4 py-2 text-center text-sm text-amber-800">
            Bạn đang xem trang công khai bằng <b>tài khoản quản trị</b>: chỉ xem để kiểm duyệt, không mua bán.{' '}
            <Link to="/admin" className="font-semibold underline underline-offset-2">
              Về trang quản trị
            </Link>
          </div>
        )}
        {user && !user.verified && (
          <div className="border-t border-amber-100 bg-amber-50/90 px-4 py-2 text-center text-sm text-amber-800">
            Xác thực email sinh viên để đăng tin, bình luận và giao dịch.{' '}
            <Link to="/verify-email" className="font-semibold underline underline-offset-2">
              Xác thực ngay
            </Link>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 animate-fade-in px-4 pb-24 pt-6 lg:pb-12">
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className={cn('hidden border-t-2 border-brand-100 bg-white', !admin && 'lg:block')}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-6 text-sm text-slate-500">
          <Logo />
          <p>Cho tặng · Trao đổi · Thanh lý — dành riêng cho sinh viên</p>
        </div>
      </footer>

      {member && <HelpBubble />}
      {admin && <AdminHelpBubble />}
      <MobileNav />
    </div>
  )
}

/** Bottom tab bar on phones, where most students will use the app. */
function MobileNav() {
  const { status, user } = useAuth()
  const tab = ({ isActive }: { isActive: boolean }) =>
    cn('flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-xs font-semibold', isActive ? 'text-brand-700' : 'text-slate-600')
  if (isAdmin(user?.roles)) {
    return (
      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center border-t-2 border-brand-100 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <NavLink to="/admin" end className={tab}>
          <ShieldAlert size={22} /> Quản trị
        </NavLink>
        <NavLink to="/admin/disputes" className={tab}>
          <FileWarning size={22} /> Khiếu nại
        </NavLink>
        <NavLink to="/admin/support" className={tab}>
          <Headset size={22} /> Hỗ trợ
        </NavLink>
        <NavLink to="/settings" className={tab}>
          <UserRound size={22} /> Tài khoản
        </NavLink>
      </nav>
    )
  }
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center border-t-2 border-brand-100 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <NavLink to="/" end className={tab}>
        <Compass size={22} /> Khám phá
      </NavLink>
      <NavLink to="/wanted" className={tab}>
        <Search size={22} /> Tìm đồ
      </NavLink>
      <Link to={status === 'authenticated' ? '/items/new' : '/login'} className="-mt-6 flex flex-1 justify-center" aria-label="Đăng tin">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-block">
          <Plus size={26} />
        </span>
      </Link>
      <NavLink to="/chat" className={tab}>
        <MessageCircle size={22} /> Tin nhắn
      </NavLink>
      <NavLink to={user ? `/users/${user.id}` : '/login'} className={tab}>
        <UserRound size={22} /> Tôi
      </NavLink>
    </nav>
  )
}
