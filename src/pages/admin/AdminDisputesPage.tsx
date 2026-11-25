import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileWarning, Scale } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { disputesApi } from '../../api/endpoints'
import type { DisputeStatus } from '../../api/types'
import { EvidenceList } from '../../components/EvidenceList'
import { Pagination } from '../../components/Pagination'
import { Badge, Button, Card, EmptyState, ErrorBox, Modal, PageHeader, Skeleton, Tabs, TextArea } from '../../components/ui'
import { errorMessage } from '../../lib/errors'
import { formatPrice, timeAgo } from '../../lib/format'
import { DISPUTE_REASON_LABELS, DISPUTE_STATUS_LABELS } from '../../lib/moderation'

type Filter = 'OPEN' | 'ALL'

/** /admin/disputes: complaints after a deal; moderators compare both sides' evidence and decide. */
export function AdminDisputesPage() {
  const [params, setParams] = useSearchParams()
  const filter: Filter = params.get('status') === 'ALL' ? 'ALL' : 'OPEN'
  const page = Number(params.get('page')) || 0
  const [openId, setOpenId] = useState<number | null>(null)
  const disputes = useQuery({
    queryKey: ['moderation', 'disputes', filter, page],
    queryFn: () => disputesApi.queue(filter === 'OPEN' ? 'OPEN' : undefined, page),
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <PageHeader title="Khiếu nại giao dịch" subtitle="Hàng giả, không đúng mô tả, hư hỏng… So sánh bằng chứng có dấu thời gian của hai bên rồi ra quyết định." />
      <div className="mb-5">
        <Tabs<Filter>
          value={filter}
          onChange={(value) => setParams(value === 'OPEN' ? {} : { status: value })}
          tabs={[
            { value: 'OPEN', label: 'Đang chờ xử lý' },
            { value: 'ALL', label: 'Tất cả' },
          ]}
        />
      </div>
      {disputes.isPending ? (
        <Skeleton className="h-40" />
      ) : disputes.isError ? (
        <ErrorBox message={errorMessage(disputes.error)} />
      ) : disputes.data.content.length === 0 ? (
        <EmptyState icon={<Scale size={26} />} title="Không có khiếu nại nào" />
      ) : (
        <>
          <Card className="divide-y divide-slate-100 overflow-hidden p-0">
            {disputes.data.content.map((dispute) => (
              <button key={dispute.id} onClick={() => setOpenId(dispute.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <FileWarning size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="rose">{DISPUTE_REASON_LABELS[dispute.reason]}</Badge>
                    <span className="text-xs text-slate-400">
                      #{dispute.id} · {timeAgo(dispute.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-medium">{dispute.item.title}</p>
                  <p className="truncate text-xs text-slate-500">
                    {dispute.buyer.fullName} khiếu nại {dispute.seller.fullName}
                    {dispute.sellerResponse ? ' · người bán đã phản hồi' : ' · chờ người bán phản hồi'}
                  </p>
                </div>
                <Badge tone={dispute.status === 'OPEN' ? 'amber' : 'slate'}>{DISPUTE_STATUS_LABELS[dispute.status]}</Badge>
              </button>
            ))}
          </Card>
          <Pagination page={disputes.data.page} totalPages={disputes.data.totalPages} onChange={(next) => setParams({ ...(filter === 'ALL' ? { status: 'ALL' } : {}), page: String(next) })} />
        </>
      )}
      {openId !== null && <DisputeDetail id={openId} onClose={() => setOpenId(null)} />}
    </div>
  )
}

function DisputeDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const queryClient = useQueryClient()
  const dispute = useQuery({ queryKey: ['moderation', 'dispute', id], queryFn: () => disputesApi.detail(id) })
  const [note, setNote] = useState('')
  const resolve = useMutation({
    mutationFn: (buyerWins: boolean) => disputesApi.resolve(id, buyerWins, note.trim() || null),
    onSuccess: () => {
      toast.success('Đã ra quyết định và thông báo cho hai bên')
      void queryClient.invalidateQueries({ queryKey: ['moderation', 'disputes'] })
      void queryClient.invalidateQueries({ queryKey: ['moderation', 'dispute', id] })
      onClose()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const data = dispute.data

  return (
    <Modal open onClose={onClose} title={`Khiếu nại #${id}`} size="lg">
      {!data ? (
        dispute.isError ? <ErrorBox message={errorMessage(dispute.error)} /> : <Skeleton className="h-60" />
      ) : (
        <div className="space-y-5">
          <section className="text-sm">
            <Link to={`/exchanges/${data.exchangeRequestId}`} target="_blank" className="font-semibold hover:underline">
              {data.item.title}
            </Link>
            <p className="text-slate-500">
              {data.item.itemType === 'SALE' ? formatPrice(data.item.price) : 'Không mất phí'} · bàn giao lúc{' '}
              {data.completedAt ? new Date(data.completedAt).toLocaleString('vi-VN') : '—'}
            </p>
          </section>
          <section className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-sky-50 p-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-500">Người mua · {data.buyer.fullName}</p>
              <p className="font-medium">{DISPUTE_REASON_LABELS[data.reason]}</p>
              <p className="whitespace-pre-line text-slate-700">{data.description}</p>
            </div>
            <div className="rounded-xl bg-violet-50 p-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-violet-500">Người bán · {data.seller.fullName}</p>
              <p className="whitespace-pre-line text-slate-700">{data.sellerResponse ?? <i className="text-slate-400">Chưa phản hồi</i>}</p>
            </div>
          </section>
          <section>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Bằng chứng ({data.evidence.length})</p>
            <EvidenceList files={data.evidence} />
          </section>
          {data.status === 'OPEN' ? (
            <section className="space-y-3 border-t border-slate-100 pt-4">
              <TextArea label="Ghi chú quyết định (gửi cho cả hai bên)" rows={2} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" loading={resolve.isPending && resolve.variables === false} onClick={() => resolve.mutate(false)}>
                  Bác khiếu nại (đúng cho người bán)
                </Button>
                <Button loading={resolve.isPending && resolve.variables === true} onClick={() => resolve.mutate(true)}>
                  Chấp nhận khiếu nại (đúng cho người mua)
                </Button>
              </div>
            </section>
          ) : (
            <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
              {DISPUTE_STATUS_LABELS[data.status]}
              {data.resolutionNote ? ` — ${data.resolutionNote}` : ''}
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}

export type { DisputeStatus }
