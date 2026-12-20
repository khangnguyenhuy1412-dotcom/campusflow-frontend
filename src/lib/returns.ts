import type { ReturnReason } from '../api/types'

/** Delivery companies offered when sending a parcel (or a return); "Khác" lets the user type one. */
export const CARRIERS = ['GHN', 'GHTK', 'Viettel Post', 'J&T Express', 'SPX Express', 'VNPost', 'Ahamove', 'Grab Express']

/** Any reason is accepted (the buyer pays the return postage); it is shown to the seller and counted. */
export const RETURN_REASON_LABELS: Record<ReturnReason, string> = {
  NOT_AS_DESCRIBED: 'Không đúng mô tả',
  DAMAGED: 'Hư hỏng',
  WRONG_ITEM: 'Sai món',
  NOT_WORKING: 'Không dùng được',
  CHANGED_MIND: 'Đổi ý',
  OTHER: 'Lý do khác',
}

/** The seller has this long after the item was sent back to confirm or dispute it, or the buyer is refunded. */
export const RETURN_CONFIRM_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

export function returnRefundDeadline(sentAt: string): string {
  return new Date(new Date(sentAt).getTime() + RETURN_CONFIRM_WINDOW_MS).toISOString()
}
