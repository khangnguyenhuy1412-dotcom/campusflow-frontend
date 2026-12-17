import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="mx-auto my-10 max-w-xl border-y border-line py-16 text-center">
      <span aria-hidden className="category-art mx-auto mb-3 block size-28" />
      <h1 className="italic text-brand-700">404</h1>
      <p className="display-title mt-3 text-2xl text-ink">Không tìm thấy trang bạn cần.</p>
      <Link to="/" className="mt-6 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-500">
        Về trang chủ
      </Link>
    </div>
  )
}
