import { useQuery } from '@tanstack/react-query'
import { Compass, FileWarning, Headset, House, MessageCircle, Plus, Search, ShieldAlert, ShieldCheck, ShoppingBag, UserRound } from 'lucide-react'
import { Suspense, useState, type FormEvent } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { chatApi, paymentsApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { AdminHelpBubble, HelpBubble } from './HelpBubble'
import { NotificationBell } from './NotificationBell'
import { ThemeToggle } from './ThemeToggle'
import { TradingBlockedBanner } from './TrustCard'
import { UserMenu } from './UserMenu'
import { cn } from '../lib/cn'
import { isAdmin } from '../lib/moderation'
import { Spinner } from './ui'

/** Pages an admin account may open: the admin area, settings, and public pages (with moderation tools; trading stays closed). */
const ADMIN_ALLOWED_PATHS = [/^\/admin(\/|$)/, /^\/settings$/, /^\/$/, /^\/wanted$/, /^\/items\/\d+$/, /^\/users\/\d+$/]

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="flex min-h-11 shrink-0 items-center gap-2.5" aria-label="CampusFlow – trang chủ">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-brand" aria-hidden>
        <ShoppingBag size={20} strokeWidth={2.2} />
      </span>
      <span className="text-xl font-extrabold tracking-tight text-ink">
        Campus<span className="text-brand-600">Flow</span>
      </span>
    </Link>
  )
}

const NAV_PILL = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-11 items-center gap-2 rounded-xl px-3.5 text-[15px] font-medium transition-colors',
    isActive ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-700 hover:bg-mist hover:text-ink',
  )

function ChatLink() {
  const unread = useQuery({ queryKey: ['chat-unread'], queryFn: chatApi.unreadCount, refetchInterval: 60_000 })
  const count = unread.data?.unread ?? 0
  return (
    <NavLink to="/chat" className={NAV_PILL} aria-label={count ? `Tin nhắn (${count} chưa đọc)` : 'Tin nhắn'}>
      <span className="relative">
        <MessageCircle size={20} aria-hidden />
        {count > 0 && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-surface" />}
      </span>
      <span className="hidden xl:inline">Tin nhắn</span>
    </NavLink>
  )
}

export function Layout() {
  const { user, status } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const onHome = location.pathname === '/' && !location.search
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
  if (admin && !ADMIN_ALLOWED_PATHS.some((pattern) => pattern.test(location.pathname))) {
    return <Navigate to="/admin" replace />
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-3 px-4 sm:gap-4">
          <Logo to={admin ? '/admin' : '/'} />
          {admin ? (
            <p className="flex-1 truncate text-sm font-semibold text-slate-500">Trang quản trị</p>
          ) : (
            <>
              <nav className="hidden flex-1 items-center justify-center gap-1 lg:flex" aria-label="Điều hướng chính">
                <NavLink to="/" end className={NAV_PILL}>
                  <House size={20} aria-hidden /> Trang chủ
                </NavLink>
                <NavLink to="/wanted" className={NAV_PILL}>
                  <Compass size={20} aria-hidden /> Tìm đồ
                </NavLink>
                {member ? (
                  <NavLink to="/items/new" className={NAV_PILL}>
                    <Plus size={20} aria-hidden /> Đăng bán
                  </NavLink>
                ) : (
                  <Link to="/login" state={{ from: '/items/new' }} className={NAV_PILL({ isActive: false })}>
                    <Plus size={20} aria-hidden /> Đăng bán
                  </Link>
                )}
                {member && <ChatLink />}
                {member && <NotificationBell labelled />}
              </nav>
              {/* Search sits in the home hero; elsewhere a compact box keeps it one click away */}
              <form
                onSubmit={search}
                className={cn('relative flex-1 lg:w-56 lg:flex-none xl:w-64', onHome ? 'max-lg:invisible lg:hidden' : 'lg:max-xl:hidden')}
                role="search"
              >
                <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden />
                <input
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="Tìm sách, laptop, xe đạp..."
                  aria-label="Tìm kiếm"
                  className="h-11 w-full rounded-xl border border-line bg-mist pl-10 pr-4 text-[15px] outline-none transition-colors placeholder:text-slate-500 focus:border-brand-500 focus:bg-surface focus:ring-4 focus:ring-brand-500/15"
                />
              </form>
            </>
          )}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ThemeToggle className="hidden sm:flex" />
            {status === 'authenticated' && user ? (
              <>
                {isStaff && !admin && (
                  <Link to="/admin" title="Trang quản trị" className="hidden h-11 w-11 items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700 md:flex">
                    <ShieldAlert size={20} />
                  </Link>
                )}
                {/* Below lg the pill nav is hidden, so the bell stays reachable here */}
                <div className={cn(member && 'lg:hidden')}>
                  <NotificationBell />
                </div>
                {admin && (
                  <Link
                    to="/admin"
                    className="hidden h-11 items-center gap-1.5 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-brand transition-colors hover:bg-brand-700 md:inline-flex"
                  >
                    <ShieldAlert size={18} /> Quản trị
                  </Link>
                )}
                <UserMenu user={user} />
              </>
            ) : status === 'anonymous' ? (
              <>
                <Link to="/login" className="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700">
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="hidden min-h-11 items-center rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-brand hover:bg-brand-700 sm:flex"
                >
                  Đăng ký
                </Link>
              </>
            ) : null}
          </div>
        </div>
        {admin && !location.pathname.startsWith('/admin') && (
          <div className="border-t border-amber-100 bg-amber-50/90 px-4 py-2 text-center text-sm text-amber-800">
            Bạn đang xem trang công khai bằng <b>tài khoản quản trị</b>: có công cụ kiểm duyệt (gỡ tin, ẩn bình luận/đánh giá, khóa tài khoản), không mua bán.{' '}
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
        {member && user?.verified && <TradingBlockedBanner load={paymentsApi.myTrust} />}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 animate-fade-in px-4 pb-24 pt-6 lg:pb-12">
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>

      {!admin && <SiteFooter />}

      {member && <HelpBubble moderator={Boolean(isStaff)} />}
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
    <footer className="mb-20 border-t border-line/70 bg-surface lg:mb-0">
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
                  <Link to={link.to} className="text-slate-600 hover:text-brand-700">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="col-span-2 rounded-2xl bg-brand-50 p-4 text-sm sm:col-span-1">
          <h2 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal text-ink">
            <ShieldCheck size={16} className="text-deal-700" aria-hidden /> Giao dịch an toàn
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600">
            <li>Hẹn gặp ở nơi công cộng trong trường</li>
            <li>Kiểm tra đồ trước khi nhận</li>
            <li>Không chuyển khoản trước cho người lạ</li>
            <li>Chỉ bấm "Đã nhận được đồ" khi đã cầm đồ trên tay</li>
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
    cn('flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-xs font-semibold', isActive ? 'text-brand-600' : 'text-slate-500')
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
        <House size={22} /> Trang chủ
      </NavLink>
      <NavLink to="/wanted" className={tab}>
        <Compass size={22} /> Tìm đồ
      </NavLink>
      <Link to={status === 'authenticated' ? '/items/new' : '/login'} className="-mt-5 flex flex-1 flex-col items-center gap-0.5 text-xs font-semibold text-brand-700">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-brand ring-4 ring-surface">
          <Plus size={26} aria-hidden />
        </span>
        Đăng bán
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
