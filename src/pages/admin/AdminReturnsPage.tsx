import { useQuery } from '@tanstack/react-query'
import { Handshake, PackageOpen, Truck, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { staffSupportApi } from '../../api/endpoints'
import type { StaffReturnEntry } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { CaseDecisionForm } from '../../components/CaseDecisionForm'
import { Badge, Card, EmptyState, ErrorBox, Modal, PageHeader, Skeleton, Tabs } from '../../components/ui'
import { errorMessage } from '../../lib/errors'
import { formatDateTime, formatPrice, timeAgo } from '../../lib/format'

type Filter = 'DISPUTED' | 'WAITING'

/**
 * /admin/returns: returns, kept apart from the support inbox. A disputed return (the seller says the item
 * came back wrong) waits here with the money held; staff compare both sides' photos and decide.
 */
export function AdminReturnsPage() {
  const [params, setParams] = useSearchParams()
  const filter: Filter = params.get('tab') === 'waiting' ? 'WAITING' : 'DISPUTED'
  // Opened from a live alert: /admin/returns?open=12
  const [openId, setOpenId] = useState<number | null>(() => Number(params.get('open')) || null)
  const returns = useQuery({
    queryKey: ['moderation', 'returns', filter],
    queryFn: () => staffSupportApi.returns(filter === 'DISPUTED'),
  })

  return (
    <div>
      <PageHeader
        title="Trả hàng"
        subtitle="Người bán báo hàng trả về không đúng: so ảnh người mua đóng gói trả với ảnh người bán mở hàng, rồi kết luận. Tiền được giữ, không nằm trong hàng chờ chi đến khi có kết luận."
      />
      <div className="mb-5">
        <Tabs<Filter>
          value={filter}
          onChange={(value) => setParams(value === 'DISPUTED' ? {} : { tab: 'waiting' })}
          tabs={[
            { value: 'DISPUTED', label: 'Cần kết luận' },
            { value: 'WAITING', label: 'Đang chờ người bán nhận lại' },
          ]}
        />
      </div>
      {returns.isPending ? (
        <Skeleton className="h-40" />
      ) : returns.isError ? (
        <ErrorBox message={errorMessage(returns.error)} />
      ) : returns.data.length === 0 ? (
        <EmptyState
          icon={<PackageOpen size={26} />}
          title={filter === 'DISPUTED' ? 'Không có vụ trả hàng nào cần kết luận' : 'Không có đơn trả hàng nào đang chờ'}
        />
      ) : (
        <Card className="divide-y divide-slate-100 overflow-hidden p-0 dark:divide-slate-800">
          {returns.data.map((entry) => (
            <ReturnRow key={entry.dealId} entry={entry} onOpen={() => setOpenId(entry.dealId)} />
          ))}
        </Card>
      )}
      {openId !== null && <ReturnCase dealId={openId} onClose={() => setOpenId(null)} />}
    </div>
  )
}

function ReturnRow({ entry, onOpen }: { entry: StaffReturnEntry; onOpen: () => void }) {
  const { itemReturn } = entry
  return (
    <button type="button" onClick={onOpen} className="flex w-full flex-wrap items-start gap-3 p-4 text-left hover:bg-mist">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
        <Undo2 size={18} />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold">
          #{entry.dealId} · {entry.itemTitle}
        </p>
        <p className="text-sm text-slate-600">
          Người mua <b>{entry.buyerName}</b> trả cho người bán <b>{entry.sellerName}</b> · {itemReturn.reasonLabel}
        </p>
        {itemReturn.disputeNote && <p className="text-sm italic text-rose-700">Người bán: “{itemReturn.disputeNote}”</p>}
        <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {entry.deliveryMethod === 'SHIPPING' ? <Truck size={13} /> : <Handshake size={13} />}
          Chọn trả {timeAgo(itemReturn.requestedAt)}
          {itemReturn.sentAt && <> · gửi trả {formatDateTime(itemReturn.sentAt)}</>}
          {itemReturn.disputedAt && <> · bị báo không đúng {timeAgo(itemReturn.disputedAt)}</>}
        </p>
      </div>
      {entry.amountHeld !== null ? <Badge tone="amber">Giữ {formatPrice(entry.amountHeld)}</Badge> : <Badge tone="slate">Tiền mặt</Badge>}
    </button>
  )
}

/** The deal with both sides' photos side by side and the decision form. */
function ReturnCase({ dealId, onClose }: { dealId: number; onClose: () => void }) {
  const { user } = useAuth()
  const deal = useQuery({ queryKey: ['staff-deal', dealId], queryFn: () => staffSupportApi.deal(dealId) })
  const ownDeal = deal.data && user && (deal.data.buyerId === user.id || deal.data.sellerId === user.id)
  return (
    <Modal open onClose={onClose} title={`Trả hàng · giao dịch #${dealId}`} size="lg">
      {deal.isPending ? (
        <Skeleton className="h-40" />
      ) : deal.isError ? (
        <ErrorBox message={errorMessage(deal.error)} />
      ) : ownDeal ? (
        <p className="text-sm text-slate-500">Bạn tham gia giao dịch này nên không thể tự quyết định; nhờ thành viên khác.</p>
      ) : (
        <CaseDecisionForm deal={deal.data} onDone={onClose} />
      )}
    </Modal>
  )
}
