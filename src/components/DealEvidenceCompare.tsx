import { useQuery } from '@tanstack/react-query'
import { Images, Undo2 } from 'lucide-react'
import { staffSupportApi } from '../api/endpoints'
import type { Evidence, StaffDeal } from '../api/types'
import { formatDateTime } from '../lib/format'
import { EvidenceList } from './EvidenceList'

/**
 * Both sides' photos and videos of a raised deal, for staff. When the item was returned, the files are
 * split at the moment the buyer chose "Trả hàng", so staff can put the buyer's packing photos next to
 * the seller's photos of opening the parcel that came back (and both against the original hand-over).
 */
export function DealEvidenceCompare({ deal }: { deal: StaffDeal }) {
  const evidence = useQuery({ queryKey: ['staff-deal-evidence', deal.id], queryFn: () => staffSupportApi.dealEvidence(deal.id) })
  const files = evidence.data ?? []
  const itemReturn = deal.itemReturn
  // The server stores whole seconds, so a file uploaded in the same second as the return counts as part of it.
  const splitAt = itemReturn ? new Date(itemReturn.requestedAt).getTime() - 1000 : null
  const atReturn = (file: Evidence) => splitAt !== null && new Date(file.createdAt).getTime() >= splitAt
  const handover = files.filter((file) => !atReturn(file))
  const returned = files.filter(atReturn)

  return (
    <section className="space-y-3 rounded-xl border border-line bg-surface p-3">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Images size={16} className="text-brand-600" /> Ảnh/video hai bên ({files.length})
      </p>

      {itemReturn && (
        <div className="space-y-1 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <p className="flex items-center gap-1.5 font-semibold">
            <Undo2 size={13} /> Người mua trả hàng: {itemReturn.reasonLabel}
          </p>
          {itemReturn.note && <p>“{itemReturn.note}”</p>}
          <p>
            Chọn trả lúc {formatDateTime(itemReturn.requestedAt)}
            {itemReturn.sentAt && <> · gửi trả lúc {formatDateTime(itemReturn.sentAt)}</>}
            {itemReturn.carrier && (
              <>
                {' '}
                qua {itemReturn.carrier} <span className="font-mono">{itemReturn.trackingCode}</span>
              </>
            )}
          </p>
          {itemReturn.disputedAt && <p className="font-semibold">Người bán báo hàng trả về không đúng lúc {formatDateTime(itemReturn.disputedAt)}.</p>}
        </div>
      )}

      {evidence.isPending ? (
        <p className="text-sm text-slate-400">Đang tải…</p>
      ) : itemReturn ? (
        <>
          <Phase title="Lúc trả hàng" hint="So ảnh người mua đóng gói trả với ảnh người bán mở hàng nhận lại." files={returned} />
          <Phase title="Lúc giao hàng ban đầu" hint="Tình trạng món đồ khi người bán giao cho người mua." files={handover} />
        </>
      ) : (
        <Phase title="Lúc giao hàng" files={files} />
      )}
    </section>
  )
}

/** One moment of the deal, buyer on the left and seller on the right. */
function Phase({ title, hint, files }: { title: string; hint?: string; files: Evidence[] }) {
  return (
    <div className="space-y-2">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Side label="Người mua" files={files.filter((file) => file.party === 'BUYER')} />
        <Side label="Người bán" files={files.filter((file) => file.party === 'SELLER')} />
      </div>
    </div>
  )
}

function Side({ label, files }: { label: string; files: Evidence[] }) {
  return (
    <div className="space-y-1.5 rounded-lg bg-mist p-2">
      <p className="text-xs font-medium text-slate-600">{label}</p>
      <EvidenceList files={files} empty={`${label} chưa tải ảnh/video nào.`} />
    </div>
  )
}
