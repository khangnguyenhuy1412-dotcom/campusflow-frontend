import { useQuery } from '@tanstack/react-query'
import { ShieldAlert, TriangleAlert, X } from 'lucide-react'
import { useState } from 'react'
import { chatApi } from '../api/endpoints'

const WARNING_TEXT: Record<string, string> = {
  SUSPICIOUS_WORDS: 'Tin nhắn có dấu hiệu thường gặp trong lừa đảo (vd: yêu cầu chuyển khoản hoặc đặt cọc trước).',
  EXTERNAL_LINK: 'Tin nhắn có đường link ra ngoài CampusFlow. Đừng nhập mật khẩu hay thông tin thẻ ở trang lạ.',
}

/** Yellow note under a message from the other person when it matches a scam pattern. */
export function MessageWarning({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0) return null
  return (
    <div className="mt-1 max-w-[78%] space-y-0.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs leading-snug text-amber-800 ring-1 ring-amber-200">
      {warnings.map((warning) => (
        <p key={warning} className="flex items-start gap-1">
          <TriangleAlert size={12} className="mt-0.5 shrink-0" /> {WARNING_TEXT[warning] ?? 'Hãy cẩn thận với tin nhắn này.'}
        </p>
      ))}
    </div>
  )
}

/**
 * Banner at the top of a conversation when the other person is new or has no deal confirmed by its receiver
 * yet. Dismissible for this visit; it comes back next time.
 */
export function CounterpartSafetyBanner({ conversationId }: { conversationId: number }) {
  const safety = useQuery({ queryKey: ['conversation', conversationId, 'safety'], queryFn: () => chatApi.safety(conversationId), staleTime: 5 * 60_000 })
  const [hidden, setHidden] = useState(false)
  const data = safety.data
  if (!data || hidden || (!data.newAccount && data.verifiedDeals > 0)) return null

  const reasons = [
    data.newAccount ? 'mới tham gia CampusFlow chưa tới 2 tuần' : null,
    data.verifiedDeals === 0 ? 'chưa có giao dịch nào được người nhận xác nhận' : null,
  ].filter(Boolean)

  return (
    <div className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
      <ShieldAlert size={16} className="mt-0.5 shrink-0" />
      <p className="flex-1">
        Người này {reasons.join(' và ')}. Hãy hẹn gặp ở nơi công cộng trong trường, kiểm tra đồ trước khi trả tiền và <b>không chuyển khoản trước</b>.
      </p>
      <button onClick={() => setHidden(true)} className="rounded p-0.5 text-amber-700 hover:bg-amber-100" aria-label="Ẩn cảnh báo">
        <X size={14} />
      </button>
    </div>
  )
}
