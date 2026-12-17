import { useQuery } from '@tanstack/react-query'
import { ArrowDownToLine, ArrowUpFromLine, BarChart3, Eye, Heart, Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { usersApi } from '../api/endpoints'
import type { UserStats } from '../api/types'
import { Card, ErrorBox, PageHeader, Skeleton } from '../components/ui'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'

const STATUS_ROWS: { key: keyof UserStats['listingsByStatus']; label: string; color: string }[] = [
  { key: 'available', label: 'Đang mở', color: 'bg-brand-500' },
  { key: 'inTransaction', label: 'Đang giao dịch', color: 'bg-amber-400' },
  { key: 'completed', label: 'Đã xong', color: 'bg-emerald-500' },
  { key: 'hidden', label: 'Đang ẩn', color: 'bg-slate-400' },
  { key: 'removed', label: 'Bị gỡ', color: 'bg-rose-500' },
]

/** /me/stats: the student's own numbers (listings, views, saves, exchanges, reputation). */
export function StatsPage() {
  const stats = useQuery({ queryKey: ['me', 'stats'], queryFn: usersApi.stats })

  return (
    <div>
      <PageHeader title="Thống kê của tôi" subtitle="Tin của bạn được xem và lưu bao nhiêu lần, đã trao tay được bao nhiêu món." />
      {stats.isPending ? (
        <div className="stat-overview grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
      ) : stats.isError ? (
        <ErrorBox message={errorMessage(stats.error)} />
      ) : (
        <StatsView stats={stats.data} />
      )}
    </div>
  )
}

function StatsView({ stats }: { stats: UserStats }) {
  const totalListings = STATUS_ROWS.reduce((sum, row) => sum + stats.listingsByStatus[row.key], 0)
  return (
    <div className="member-stats space-y-6">
      <div className="stat-overview grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Tile icon={<Eye size={20} />} tone="bg-brand-50 text-brand-600" label="Lượt xem tin" value={stats.totalViews} />
        <Tile icon={<Heart size={20} />} tone="bg-rose-50 text-rose-600" label="Lượt lưu tin" value={stats.totalFavorites} />
        <Tile icon={<ArrowUpFromLine size={20} />} tone="bg-emerald-50 text-emerald-600" label="Món đã trao / bán" value={stats.exchangesAsOwner} />
        <Tile icon={<ArrowDownToLine size={20} />} tone="bg-amber-50 text-amber-600" label="Món đã nhận / mua" value={stats.exchangesAsRequester} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Tin đăng theo trạng thái</h2>
            <span className="text-sm text-slate-500">{totalListings} tin</span>
          </div>
          {totalListings === 0 ? (
            <p className="text-sm text-slate-500">
              Bạn chưa đăng tin nào.{' '}
              <Link to="/items/new" className="font-medium text-brand-600">
                Đăng tin đầu tiên →
              </Link>
            </p>
          ) : (
            <>
              <div className="mb-5 flex h-3 overflow-hidden rounded-full bg-slate-100" role="img" aria-label="Tỷ lệ tin theo trạng thái">
                {STATUS_ROWS.map((row) =>
                  stats.listingsByStatus[row.key] ? (
                    <div key={row.key} className={row.color} style={{ width: `${(stats.listingsByStatus[row.key] / totalListings) * 100}%` }} />
                  ) : null,
                )}
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {STATUS_ROWS.map((row) => (
                  <li key={row.key}>
                    <Link
                      to={`/me/items?status=${statusParam(row.key)}`}
                      className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition hover:bg-slate-50"
                    >
                      <span className={cn('h-2.5 w-2.5 rounded-full', row.color)} />
                      <span className="flex-1 text-slate-600">{row.label}</span>
                      <span className="font-semibold tabular-nums">{stats.listingsByStatus[row.key]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
            <Star size={22} className="fill-amber-400" />
          </span>
          <p className="text-3xl font-medium tracking-tight tabular-nums">{stats.reviewCount > 0 && stats.reputationScore !== null ? stats.reputationScore.toFixed(1) : '—'}</p>
          <p className="text-sm text-slate-500">Điểm uy tín · {stats.reviewCount} đánh giá</p>
          <p className="mt-3 text-xs text-slate-500">Hoàn tất giao dịch đúng hẹn và mô tả đồ trung thực để được đánh giá cao.</p>
        </Card>
      </div>

      <p className="flex items-center gap-2 text-xs text-slate-500">
        <BarChart3 size={14} /> Mỗi người xem chỉ được tính một lượt mỗi giờ; lượt bạn tự xem tin của mình không được tính.
      </p>
    </div>
  )
}

function statusParam(key: keyof UserStats['listingsByStatus']): string {
  return { available: 'AVAILABLE', inTransaction: 'IN_TRANSACTION', completed: 'COMPLETED', hidden: 'HIDDEN', removed: 'REMOVED' }[key]
}

function Tile({ icon, tone, label, value }: { icon: ReactNode; tone: string; label: string; value: number }) {
  return (
    <Card className="p-5">
      <span className={cn('mb-3 flex h-10 w-10 items-center justify-center rounded-xl', tone)}>{icon}</span>
      <p className="text-3xl font-medium tracking-tight tabular-nums">{value.toLocaleString('vi-VN')}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </Card>
  )
}
