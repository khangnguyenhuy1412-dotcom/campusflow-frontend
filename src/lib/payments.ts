import type { PaymentStatus } from '../api/types'

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Chờ thanh toán',
  PAID: 'Đã thanh toán · đang giữ tiền',
  RELEASE_PENDING: 'Chờ chuyển cho người bán',
  SETTLED: 'Đã chuyển cho người bán',
  REFUND_PENDING: 'Chờ hoàn tiền',
  REFUNDED: 'Đã hoàn tiền',
  FAILED: 'Thanh toán thất bại',
  EXPIRED: 'Hết hạn',
}

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, 'amber' | 'brand' | 'emerald' | 'slate' | 'rose'> = {
  PENDING: 'amber',
  PAID: 'brand',
  RELEASE_PENDING: 'brand',
  SETTLED: 'emerald',
  REFUND_PENDING: 'amber',
  REFUNDED: 'slate',
  FAILED: 'rose',
  EXPIRED: 'slate',
}

/** payOS sends the buyer to its own site; the simulator is a page of this app. */
export function isExternalCheckout(url: string): boolean {
  return /^https:\/\//i.test(url)
}
