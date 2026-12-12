import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowLeftRight, ArrowRight, Inbox, Send } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { assetUrl } from '../api/client'
import { exchangesApi } from '../api/endpoints'
import type { ExchangeRequest, ExchangeStatus } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { ExchangeStatusBadge } from '../components/ExchangeStatusBadge'
import { Pagination } from '../components/Pagination'
import { Avatar, EmptyState, ErrorBox, PageHeader, Skeleton, Tabs } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { EXCHANGE_STATUS_LABELS, priceLabel, timeAgo } from '../lib/format'

type Direction = 'received' | 'sent'

export function ExchangesPage() {
  const [params, setParams] = useSearchParams()
  const direction: Direction = params.get('tab') === 'sent' ? 'sent' : 'received'
  const status = (Object.keys(EXCHANGE_STATUS_LABELS) as ExchangeStatus[]).find((value) => value === params.get('status'))
  const page = Number(params.get('page')) || 0

  const requests = useQuery({
    queryKey: ['exchanges', direction, status, page],
    queryFn: () => (direction === 'sent' ? exchangesApi.sent(status, page) : exchangesApi.received(status, page)),
    placeholderData: keepPreviousData,
  })

  function set(key: string, value: string | undefined) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next)
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Giao dịch" subtitle="Theo dõi các yêu cầu mua, xin nhận và trao đổi của bạn." />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs<Direction>
          value={direction}
          onChange={(value) => set('tab', value === 'received' ? undefined : value)}
          tabs={[
            { value: 'received', label: <span className="flex items-center gap-1.5"><Inbox size={15} /> Đã nhận</span> },
            { value: 'sent', label: <span className="flex items-center gap-1.5"><Send size={15} /> Đã gửi</span> },
          ]}
        />
        <select
          value={status ?? ''}
          onChange={(event) => set('status', event.target.value || undefined)}
          className="h-10 rounded-xl border border-slate-200 bg-surface px-3 text-sm shadow-sm outline-none"
          aria-label="Lọc theo trạng thái"
        >
          <option value="">Mọi trạng thái</option>
          {Object.entries(EXCHANGE_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {requests.isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
      ) : requests.isError ? (
        <ErrorBox message={errorMessage(requests.error)} />
      ) : requests.data.content.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight size={26} />}
          title={direction === 'received' ? 'Chưa có ai gửi yêu cầu' : 'Bạn chưa gửi yêu cầu nào'}
          description={direction === 'received' ? 'Khi có người muốn mua, xin hoặc đổi đồ của bạn, yêu cầu sẽ hiện ở đây.' : 'Tìm món bạn thích và gửi yêu cầu cho người đăng.'}
          action={
            <Link to={direction === 'received' ? '/items/new' : '/'} className="inline-flex items-center gap-1 rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">
              {direction === 'received' ? 'Đăng tin mới' : 'Khám phá đồ'} <ArrowRight size={16} />
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {requests.data.content.map((request) => (
              <RequestRow key={request.id} request={request} />
            ))}
          </div>
          <Pagination page={requests.data.page} totalPages={requests.data.totalPages} onChange={(next) => set('page', next ? String(next) : undefined)} />
        </>
      )}
    </div>
  )
}

function RequestRow({ request }: { request: ExchangeRequest }) {
  const { user } = useAuth()
  const incoming = request.owner.id === user?.id
  const counterpart = incoming ? request.requester : request.owner
  return (
    <Link
      to={`/exchanges/${request.id}`}
      className="flex gap-4 rounded-2xl border border-slate-200/80 bg-surface p-4 shadow-sm transition hover:border-brand-200 hover:shadow-md"
    >
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
        {request.item.thumbnailUrl && <img src={assetUrl(request.item.thumbnailUrl) ?? undefined} alt="" className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="line-clamp-1 font-semibold text-slate-900">{request.item.title}</p>
          <ExchangeStatusBadge status={request.status} />
        </div>
        <p className="text-sm font-medium text-brand-700">{priceLabel(request.item.itemType, request.item.price)}</p>
        <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
          <Avatar name={counterpart.fullName} url={counterpart.avatarUrl} size={22} className="ring-1" />
          <span className="truncate">
            {incoming ? `${counterpart.fullName} gửi yêu cầu` : `Gửi tới ${counterpart.fullName}`} · {timeAgo(request.createdAt)}
          </span>
        </div>
        {request.offeredItem && <p className="mt-1 truncate text-xs text-amber-700">Đổi bằng: {request.offeredItem.title}</p>}
      </div>
    </Link>
  )
}
