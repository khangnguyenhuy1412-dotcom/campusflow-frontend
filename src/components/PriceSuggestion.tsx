import { useQuery } from '@tanstack/react-query'
import { Lightbulb } from 'lucide-react'
import { itemsApi } from '../api/endpoints'
import type { ItemCondition } from '../api/types'
import { CONDITION_LABELS, formatPrice } from '../lib/format'

/**
 * Reference prices shown while a student prices a SALE listing: the median and the usual range of
 * what similar items sold for on CampusFlow, with how much data that is based on.
 */
export function PriceSuggestion({ categoryId, condition, onUse }: { categoryId: number | null; condition: ItemCondition; onUse: (price: number) => void }) {
  const suggestion = useQuery({
    queryKey: ['price-suggestion', categoryId, condition],
    queryFn: () => itemsApi.priceSuggestion(categoryId!, condition),
    enabled: categoryId !== null,
    staleTime: 5 * 60_000,
  })
  if (categoryId === null || !suggestion.data) return null
  const data = suggestion.data
  if (data.basis === 'NONE' || data.median === null) {
    return (
      <p className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
        <Lightbulb size={14} className="mt-0.5 shrink-0" /> Chưa đủ dữ liệu để gợi ý giá cho danh mục này. Bạn có thể tham khảo các tin tương tự trên trang chủ.
      </p>
    )
  }
  const source =
    data.basis === 'COMPLETED'
      ? `${data.completedCount} giao dịch đã hoàn tất`
      : data.completedCount === 0
        ? `${data.listedCount} tin đang bán (chưa có giao dịch hoàn tất)`
        : `${data.completedCount} giao dịch và ${data.listedCount} tin đang bán`
  const range = data.p25 === data.p75 ? `ở mức ${formatPrice(data.p25!)}` : `ở khoảng ${formatPrice(data.p25!)} – ${formatPrice(data.p75!)}`

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 font-medium text-amber-900">
          <Lightbulb size={16} /> Giá tham khảo: <b className="tabular-nums">{formatPrice(data.median)}</b>
        </p>
        <button type="button" onClick={() => onUse(data.median!)} className="rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-amber-800 shadow-sm ring-1 ring-amber-200 hover:bg-amber-100">
          Dùng giá này
        </button>
      </div>
      <p className="mt-1 text-xs text-amber-800/80">
        Phần lớn {range} (thấp nhất {formatPrice(data.min!)}, cao nhất {formatPrice(data.max!)}). Dựa trên {source}
        {data.sameCondition ? ` cùng tình trạng “${CONDITION_LABELS[condition].toLowerCase()}”` : ' trong cả danh mục'}.
      </p>
    </div>
  )
}
