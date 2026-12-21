import { useQuery } from '@tanstack/react-query'
import { Compass, FileWarning, Headset, Heart, MessageCircle, Plus, Search, ShieldAlert, ShieldCheck, UserRound, Zap } from 'lucide-react'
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
    <Link to={to} className="wordmark" aria-label="CampusFlow – trang chủ">
      Campus<em>Flow</em>
    </Link>
  )
}

function ChatLink({ mobile = false }: { mobile?: boolean }) {
  const { status } = useAuth()
  const unread = useQuery({ queryKey: ['chat-unread'], queryFn: chatApi.unreadCount, refetchInterval: 60_000, enabled: status === 'authenticated' })
  const count = status === 'authenticated' ? (unread.data?.unread ?? 0) : 0

  return (
    <NavLink
      to="/chat"
      className={mobile ? mobileTab : 'relative hidden size-11 items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700 lg:flex'}
      aria-label={count ? `Tin nhắn, ${count} chưa đọc` : 'Tin nhắn'}
      title="Tin nhắn"
    >
      <span className="relative" aria-hidden>
        <MessageCircle size={mobile ? 22 : 20} />
        {count > 0 && (
          <span className="absolute -right-2.5 -top-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-0.5 text-[9px] font-bold text-white ring-2 ring-surface">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </span>
      {mobile && 'Tin nhắn'}
    </NavLink>
  )
}

const NAV_LINK = ({ isActive }: { isActive: boolean }) =>
  cn('flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-semibold transition-colors', isActive ? 'text-ink' : 'text-slate-600 hover:text-brand-700')

export function Layout() {
  const { user, status } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  // HomePage owns the category query and URL filters. This slot only positions its menu.
  const [categorySlot, setCategorySlot] = useState<HTMLDivElement | null>(null)
  const home = location.pathname === '/'
  const heroSearch = home && !Number(params.get('page')) && [...params.keys()].every((key) => key === 'page' || key === 'sort')
  const urlKeyword = home ? (params.get('keyword') ?? '') : ''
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
    <div className="site-shell flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-header">
        <div className={cn('site-bar', heroSearch && !admin && 'site-cover', member && 'site-member')}>
          <Logo to={admin ? '/admin' : '/'} />
          {!admin && (
            <nav aria-label="Điều hướng chính" className="hidden items-center gap-0.5 lg:flex xl:gap-1">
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
          {home && !admin && <div ref={setCategorySlot} className="category-slot" />}
          {admin ? (
            <p className="hidden flex-1 truncate text-sm font-semibold text-slate-500 sm:block">Trang quản trị</p>
          ) : heroSearch ? (
            <span className="hidden flex-1 sm:block" />
          ) : (
            <form onSubmit={search} className="site-search relative min-w-0" role="search" aria-label="Tìm kiếm trên CampusFlow">
              <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="Tìm giáo trình, laptop, xe đạp..."
                aria-label="Tìm kiếm"
                className="h-11 w-full rounded-lg border border-line bg-mist pl-10 pr-3 text-base text-ink transition-colors placeholder:text-slate-500 focus:bg-surface sm:text-sm"
              />
            </form>
          )}
          <div className="site-actions ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
            <ThemeToggle className={status === 'authenticated' ? 'hidden sm:flex' : 'flex max-[359px]:w-9'} />
            {status === 'authenticated' && user ? (
              <>
                {isStaff && !admin && (
                  <Link to="/admin" title="Trang quản trị" className="hidden h-11 w-11 items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700 md:flex">
                    <ShieldAlert size={20} />
                  </Link>
                )}
                {!admin && <ChatLink />}
                {!admin && (
                  <NavLink
                    to="/me/favorites"
                    className={({ isActive }) => cn('saved-link flex size-11 items-center justify-center rounded-xl text-ink hover:bg-brand-50 hover:text-brand-700', isActive && 'bg-rose-50 text-rose-600')}
                    aria-label="Tin đã lưu"
                    title="Tin đã lưu"
                  >
                    <Heart size={20} aria-hidden />
                  </NavLink>
                )}
                <NotificationBell />
                {admin ? (
                  <Link
                    to="/admin"
                    className="hidden h-11 items-center gap-1.5 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-brand transition-colors hover:bg-brand-700 md:inline-flex"
                  >
                    <ShieldAlert size={18} /> Quản trị
                  </Link>
                ) : (
                  <Link
                    to="/items/new"
                    className="hidden h-11 items-center gap-1.5 rounded-md bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-500 md:inline-flex"
                  >
                    <Plus size={18} /> Đăng tin
                  </Link>
                )}
                <UserMenu user={user} />
              </>
            ) : status === 'anonymous' ? (
              <>
                <Link to="/login" className="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-800 max-[359px]:px-2">
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="hidden min-h-11 items-center rounded-md bg-ink px-6 text-sm font-semibold text-canvas transition hover:bg-brand-600 hover:text-white sm:flex"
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

      <main className="mx-auto w-full max-w-7xl flex-1 animate-fade-in px-4 pb-24 pt-3 sm:pt-5 lg:pb-12">
        <Suspense fallback={<Spinner />}>
          <Outlet context={categorySlot} />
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
      { label: 'Bảng xếp hạng', to: '/leaderboard' },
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
    <footer className="mb-20 border-t border-line bg-mist lg:mb-0">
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
        <div className="col-span-2 border-t border-line pt-4 text-sm sm:col-span-1 sm:border-t-0 sm:pt-0">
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
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-slate-500">© 2026 CampusFlow. Đồ án tốt nghiệp, Khoa Công nghệ Thông tin, Trường ĐH Sư phạm Kỹ thuật TP. HCM.{' '}
          <a href="/uploads/items/demo-photos/nguon-anh.html" className="underline hover:text-brand-700">Nguồn ảnh minh họa</a>
        </p>
      </div>
    </footer>
  )
}

const mobileTab = ({ isActive }: { isActive: boolean }) =>
  cn('m-0.5 flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-center text-[11px] font-semibold sm:text-xs', isActive ? 'text-brand-700' : 'text-slate-600')

/** Bottom tab bar on phones, where most students will use the app. */
function MobileNav() {
  const { status, user } = useAuth()
  if (isAdmin(user?.roles)) {
    return (
      <nav className="mobile-navigation fixed inset-x-0 bottom-0 z-20 flex items-center border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <NavLink to="/admin" end className={mobileTab}>
          <ShieldAlert size={22} /> Quản trị
        </NavLink>
        <NavLink to="/admin/disputes" className={mobileTab}>
          <FileWarning size={22} /> Khiếu nại
        </NavLink>
        <NavLink to="/admin/support" className={mobileTab}>
          <Headset size={22} /> Hỗ trợ
        </NavLink>
        <NavLink to="/settings" className={mobileTab}>
          <UserRound size={22} /> Tài khoản
        </NavLink>
      </nav>
    )
  }
  return (
    <nav className="mobile-navigation fixed inset-x-0 bottom-0 z-20 flex items-center border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <NavLink to="/" end className={mobileTab}>
        <Compass size={22} /> Khám phá
      </NavLink>
      <NavLink to="/wanted" className={mobileTab}>
        <Search size={22} /> Tìm đồ
      </NavLink>
      <Link to={status === 'authenticated' ? '/items/new' : '/login'} className="post-tab -mt-5 flex flex-1 flex-col items-center gap-0.5 text-xs font-semibold text-brand-700">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-canvas ring-4 ring-surface">
          <Plus size={26} aria-hidden />
        </span>
        Đăng bán
      </Link>
      <ChatLink mobile />
      <NavLink to={user ? `/users/${user.id}` : '/login'} className={mobileTab}>
        <UserRound size={22} /> Tôi
      </NavLink>
    </nav>
  )
}
