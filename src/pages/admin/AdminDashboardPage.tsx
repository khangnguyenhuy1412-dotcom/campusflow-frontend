import { useQuery } from '@tanstack/react-query'
import { ArrowLeftRight, Ban, Flag, ShieldCheck, Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router'
import { adminApi } from '../../api/endpoints'
import type { AdminStats } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { Card, ErrorBox, PageHeader, Skeleton } from '../../components/ui'
import { errorMessage } from '../../lib/errors'
import { EXCHANGE_STATUS_LABELS, STATUS_LABELS } from '../../lib/format'
import { isAdmin } from '../../lib/moderation'

export function AdminDashboardPage() {
  const { user } = useAuth()
  const stats = useQuery({ queryKey: ['admin', 'stats'], queryFn: adminApi.stats, enabled: isAdmin(user?.roles) })

  // Moderators have no dashboard; their home is the report queue
  if (!isAdmin(user?.roles)) return <Navigate to="/admin/reports" replace />
  if (stats.isError) return <ErrorBox message={errorMessage(stats.error)} />

  return (
    <div className="space-y-6">
      <PageHeader title="Tổng quan" subtitle="Tình hình CampusFlow trong 30 ngày gần nhất." />
      {stats.isPending ? (
        <div className="admin-metrics grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
      ) : (
        <Dashboard stats={stats.data} />
      )}
    </div>
  )
}

function Dashboard({ stats }: { stats: AdminStats }) {
  const { totals, last30Days } = stats
  const sum = (key: 'newUsers' | 'newItems' | 'completedExchanges') => last30Days.reduce((total, day) => total + day[key], 0)
  return (
    <>
      <div className="admin-metrics grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <StatTile icon={<Users size={18} />} label="Người dùng" value={totals.users} />
        <StatTile icon={<ShieldCheck size={18} />} label="Đã xác thực" value={totals.verifiedUsers} note={`${Math.round((totals.verifiedUsers / Math.max(totals.users, 1)) * 100)}% tổng số`} />
        <StatTile icon={<ArrowLeftRight size={18} />} label="Giao dịch xong (7 ngày)" value={totals.completedExchangesLast7Days} />
        <StatTile icon={<Flag size={18} />} label="Báo cáo chờ xử lý" value={totals.openReports} to="/admin/reports" alert={totals.openReports > 0} />
        <StatTile icon={<Ban size={18} />} label="Tài khoản bị khóa" value={totals.bannedUsers} to="/admin/users?status=BANNED" />
      </div>

      {/* One small chart per measure: they have different scales, so they never share an axis */}
      <div className="grid gap-4 lg:grid-cols-3">
        <DailyBars title="Người dùng mới" total={sum('newUsers')} days={last30Days.map((day) => ({ date: day.date, value: day.newUsers }))} />
        <DailyBars title="Tin đăng mới" total={sum('newItems')} days={last30Days.map((day) => ({ date: day.date, value: day.newItems }))} />
        <DailyBars title="Giao dịch hoàn tất" total={sum('completedExchanges')} days={last30Days.map((day) => ({ date: day.date, value: day.completedExchanges }))} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <RankedBars title="Tin đăng theo trạng thái" rows={Object.entries(stats.itemsByStatus).map(([key, count]) => ({ name: STATUS_LABELS[key as keyof typeof STATUS_LABELS] ?? key, count }))} />
        <RankedBars
          title="Giao dịch theo trạng thái"
          rows={Object.entries(stats.exchangesByStatus).map(([key, count]) => ({ name: EXCHANGE_STATUS_LABELS[key as keyof typeof EXCHANGE_STATUS_LABELS] ?? key, count }))}
        />
        <RankedBars title="Danh mục nhiều tin nhất" rows={stats.topCategories} />
        <RankedBars title="Trường có nhiều sinh viên nhất" rows={stats.topUniversities} />
        <RankedBars title="Tin được xem nhiều nhất (đang mở)" rows={stats.topViewedItems} />
      </div>
    </>
  )
}

function StatTile({ icon, label, value, note, to, alert = false }: { icon: ReactNode; label: string; value: number; note?: string; to?: string; alert?: boolean }) {
  const body = (
    <Card className="h-full min-w-0 transition-colors hover:border-brand-300">
      <div className="flex min-h-10 items-start gap-2 text-sm text-slate-600">
        <span className={alert ? 'text-rose-600' : 'text-brand-600'}>{icon}</span>
        {label}
      </div>
      <p className="mt-2 text-3xl font-medium tracking-tight text-ink tabular-nums">{value.toLocaleString('vi-VN')}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </Card>
  )
  return to ? <Link to={to}>{body}</Link> : body
}

const CHART_HEIGHT = 120

/** Daily counts as thin bars with a hover tooltip; one series, so the title names it and no legend is needed. */
function DailyBars({ title, total, days }: { title: string; total: number; days: { date: string; value: number }[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...days.map((day) => day.value))
  const slot = 100 / Math.max(days.length, 1)
  const label = (iso: string) => new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
  const active = hover === null ? null : days[hover]

  return (
    <Card>
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-medium text-slate-600">{title}</p>
        <p className="text-xs text-slate-500">cao nhất {max}/ngày</p>
      </div>
      <p className="text-2xl font-medium text-ink tabular-nums">{total.toLocaleString('vi-VN')}</p>
      <div className="relative mt-3" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 100 ${CHART_HEIGHT}`} preserveAspectRatio="none" className="h-32 w-full" role="img" aria-label={`${title}: ${total} trong 30 ngày`}>
          <line x1="0" x2="100" y1={CHART_HEIGHT - 0.5} y2={CHART_HEIGHT - 0.5} stroke="#e2e8f0" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {days.map((day, index) => {
            const height = day.value === 0 ? 0 : Math.max(3, (day.value / max) * (CHART_HEIGHT - 8))
            return (
              <g key={day.date}>
                {/* The hit area is the whole column, bigger than the bar itself */}
                <rect x={index * slot} y="0" width={slot} height={CHART_HEIGHT} fill="transparent" onMouseEnter={() => setHover(index)} />
                {height > 0 && (
                  <rect
                    x={index * slot + slot * 0.18}
                    y={CHART_HEIGHT - height}
                    width={slot * 0.64}
                    height={height}
                    rx="1.2"
                    className={hover === index ? 'fill-brand-700' : 'fill-brand-500'}
                    pointerEvents="none"
                  />
                )}
              </g>
            )
          })}
        </svg>
        {active && hover !== null && (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs text-canvas shadow-lg"
            style={{ left: `${(hover + 0.5) * slot}%` }}
          >
            <span className="text-slate-300">{label(active.date)}</span> · <b>{active.value}</b>
          </div>
        )}
        <div className="mt-1 flex justify-between text-xs text-slate-500">
          <span>{days[0] && label(days[0].date)}</span>
          <span>{days.length > 0 && label(days[days.length - 1].date)}</span>
        </div>
      </div>
    </Card>
  )
}

function RankedBars({ title, rows }: { title: string; rows: { name: string; count: number }[] }) {
  const sorted = [...rows].filter((row) => row.count > 0).sort((a, b) => b.count - a.count)
  const max = Math.max(1, ...sorted.map((row) => row.count))
  return (
    <Card>
      <p className="mb-4 text-sm font-medium text-slate-600">{title}</p>
      {sorted.length === 0 ? (
        <p className="text-sm text-slate-400">Chưa có dữ liệu</p>
      ) : (
        <ul className="space-y-3">
          {sorted.map((row) => (
            <li key={row.name} title={`${row.name}: ${row.count}`}>
              <div className="mb-1 flex justify-between gap-3 text-sm">
                <span className="truncate text-slate-700">{row.name}</span>
                <span className="font-semibold tabular-nums text-slate-900">{row.count.toLocaleString('vi-VN')}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-brand-500" style={{ width: `${(row.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
