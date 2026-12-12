import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="py-20 text-center">
      <p className="text-5xl font-bold text-brand-600">404</p>
      <p className="mt-3 text-slate-600">Không tìm thấy trang bạn cần.</p>
      <Link to="/" className="mt-6 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-500">
        Về trang chủ
      </Link>
    </div>
  )
}
