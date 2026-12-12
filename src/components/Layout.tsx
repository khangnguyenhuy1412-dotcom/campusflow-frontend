import { useQuery } from '@tanstack/react-query'
import { Compass, FileWarning, Headset, MessageCircle, Plus, Search, ShieldAlert, ShieldCheck, UserRound, Zap } from 'lucide-react'
import { Suspense, useState, type FormEvent } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { chatApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { AdminHelpBubble, HelpBubble } from './HelpBubble'
import { NotificationBell } from './NotificationBell'
import { ThemeToggle } from './ThemeToggle'
import { UserMenu } from './UserMenu'
import { cn } from '../lib/cn'
import { isAdmin } from '../lib/moderation'
import { Spinner } from './ui'

/** Pages an admin account may open: the admin area, account settings and read-only public pages. */
const ADMIN_ALLOWED_PATHS = [/^\/admin(\/|$)/, /^\/settings$/, /^\/items\/\d+$/, /^\/users\/\d+$/]

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="flex min-h-11 shrink-0 items-center" aria-label="CampusFlow – trang chủ">
      {/* Wordmark only; the brand colour is the ink of a student's ballpoint pen */}
      <span className="font-display text-2xl font-extrabold tracking-tight text-brand-700">campusflow</span>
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
  cn('flex h-16 items-center gap-1.5 border-b-2 px-2 text-sm font-semibold transition-colors', isActive ? 'border-ink text-ink' : 'border-transparent text-slate-600 hover:text-ink')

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
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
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
          <form onSubmit={search} className={cn('relative flex-1', location.pathname === '/' && !location.search && 'max-sm:invisible')} role="search">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Tìm giáo trình, laptop, xe đạp..."
              aria-label="Tìm kiếm"
              className="h-11 w-full rounded-[10px] border border-transparent bg-mist pl-10 pr-4 text-[15px] outline-none transition-colors placeholder:text-slate-500 focus:border-ink focus:bg-surface focus:ring-2 focus:ring-ink/10"
            />
          </form>
          )}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ThemeToggle className="hidden sm:flex" />
            {status === 'authenticated' && user ? (
              <>
                {isStaff && !admin && (
                  <Link to="/admin" title="Trang quản trị" className="hidden h-11 w-11 items-center justify-center rounded-[10px] text-slate-700 transition-colors hover:bg-mist hover:text-ink md:flex">
                    <ShieldAlert size={18} />
                  </Link>
                )}
                {!admin && <ChatLink />}
                <NotificationBell />
                {admin ? (
                  <Link
                    to="/admin"
                    className="hidden h-11 items-center gap-1.5 rounded-[10px] bg-ink px-4 text-sm font-semibold text-canvas transition-colors hover:opacity-90 md:inline-flex"
                  >
                    <ShieldAlert size={18} /> Quản trị
                  </Link>
                ) : (
                  <Link
                    to="/items/new"
                    className="hidden h-11 items-center gap-1.5 rounded-[10px] bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-500 md:inline-flex"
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
                  className="hidden min-h-11 items-center rounded-[10px] bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-500 sm:flex"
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

      {!admin && <SiteFooter />}

      {member && <HelpBubble />}
      {admin && <AdminHelpBubble />}
      <MobileNav />
    </div>
  )
}

const FOOTER_COLUMNS: { title: string; links: { label: string; to: string }[] }[] = [
  {
    title: 'Mua bán',
    links: [
      { label: 'Tin mới đăng', to: '/' },
      { label: 'Đồ cho tặng', to: '/?type=GIVEAWAY' },
      { label: 'Đồ trao đổi', to: '/?type=EXCHANGE' },
      { label: 'Tin tìm đồ', to: '/wanted' },
      { label: 'Cần gấp ở trường', to: '/urgent' },
    ],
  },
  {
    title: 'Tài khoản',
    links: [
      { label: 'Đăng tin mới', to: '/items/new' },
      { label: 'Tin của tôi', to: '/me/items' },
      { label: 'Giao dịch', to: '/exchanges' },
      { label: 'Tin đã lưu', to: '/me/favorites' },
      { label: 'Cài đặt', to: '/settings' },
    ],
  },
  {
    title: 'Hỗ trợ',
    links: [
      { label: 'Nhắn ban quản trị', to: '/support' },
      { label: 'Đăng ký bằng email trường', to: '/register' },
      { label: 'Quên mật khẩu', to: '/forgot-password' },
    ],
  },
]

/** Full footer: what CampusFlow is, where things are, and the safety rules people should know before meeting. */
function SiteFooter() {
  return (
    <footer className="mb-20 border-t border-line bg-surface lg:mb-0">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.3fr]">
        <div className="col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-600">
            Chợ đồ cũ dành riêng cho sinh viên: cho tặng, trao đổi và thanh lý giáo trình, đồ phòng trọ, thiết bị học tập ngay trong trường.
          </p>
          <p className="mt-3 text-sm text-slate-600">Chỉ tài khoản email sinh viên (.edu.vn) mới được đăng tin và giao dịch.</p>
        </div>
        {FOOTER_COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="font-sans text-sm font-semibold tracking-normal text-ink">{column.title}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {column.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-slate-600 hover:text-ink hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="col-span-2 rounded-xl bg-mist p-4 text-sm sm:col-span-1">
          <h2 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal text-ink">
            <ShieldCheck size={16} className="text-deal-700" aria-hidden /> Giao dịch an toàn
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600">
            <li>Hẹn gặp ở nơi công cộng trong trường</li>
            <li>Kiểm tra đồ trước khi nhận</li>
            <li>Không chuyển khoản trước cho người lạ</li>
            <li>Quét mã QR bàn giao khi nhận đồ</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-slate-500">© 2026 CampusFlow. Đồ án tốt nghiệp, Khoa Công nghệ Thông tin, Trường ĐH Sư phạm Kỹ thuật TP. HCM.</p>
      </div>
    </footer>
  )
}

/** Bottom tab bar on phones, where most students will use the app. */
function MobileNav() {
  const { status, user } = useAuth()
  const tab = ({ isActive }: { isActive: boolean }) =>
    cn('flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-xs font-semibold', isActive ? 'text-brand-700' : 'text-slate-600')
  if (isAdmin(user?.roles)) {
    return (
      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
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
    <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <NavLink to="/" end className={tab}>
        <Compass size={22} /> Khám phá
      </NavLink>
      <NavLink to="/wanted" className={tab}>
        <Search size={22} /> Tìm đồ
      </NavLink>
      <Link to={status === 'authenticated' ? '/items/new' : '/login'} className="-mt-5 flex flex-1 flex-col items-center gap-0.5 text-xs font-semibold text-brand-700">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white ring-4 ring-canvas">
          <Plus size={26} aria-hidden />
        </span>
        Đăng tin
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
