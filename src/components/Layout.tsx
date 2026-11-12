import { useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { Avatar } from './ui'

export function Layout() {
  const { user, status, logout } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const urlKeyword = params.get('keyword') ?? ''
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

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link to="/" className="shrink-0 text-xl font-bold text-brand-700">
            CampusFlow
          </Link>
          <form onSubmit={search} className="flex-1" role="search">
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Tìm giáo trình, quạt, máy tính..."
              aria-label="Tìm kiếm"
              className="w-full rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-brand-500 focus:bg-white"
            />
          </form>
          <nav className="flex shrink-0 items-center gap-2 text-sm">
            {status === 'authenticated' && user ? (
              <>
                <span className="hidden items-center gap-2 sm:flex">
                  <Avatar name={user.fullName} url={user.avatarUrl} size={32} />
                  <span className="max-w-32 truncate font-medium">{user.fullName}</span>
                </span>
                <button
                  onClick={async () => {
                    await logout()
                    navigate('/')
                  }}
                  className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100"
                >
                  Đăng xuất
                </button>
              </>
            ) : status === 'anonymous' ? (
              <>
                <NavLink to="/login" className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100">
                  Đăng nhập
                </NavLink>
                <NavLink to="/register" className="rounded-lg bg-brand-600 px-3 py-2 font-medium text-white hover:bg-brand-700">
                  Đăng ký
                </NavLink>
              </>
            ) : null}
          </nav>
        </div>
        {user && !user.verified && (
          <div className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-800">
            Xác thực email sinh viên để đăng tin, bình luận và trao đổi.{' '}
            <Link to="/verify-email" className="font-medium underline">
              Xác thực ngay
            </Link>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-500">
        CampusFlow — trao đổi và thanh lý đồ dùng cho sinh viên
      </footer>
    </div>
  )
}
