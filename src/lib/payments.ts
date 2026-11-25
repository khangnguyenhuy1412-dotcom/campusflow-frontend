import type { PaymentStatus } from '../api/types'

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Chờ thanh toán',
  PAID: 'Đã thanh toán · đang giữ tiền',
  SETTLED: 'Đã chuyển cho người bán',
  REFUNDED: 'Đã hoàn tiền',
  FAILED: 'Thanh toán thất bại',
  EXPIRED: 'Hết hạn',
}

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, 'amber' | 'brand' | 'emerald' | 'slate' | 'rose'> = {
  PENDING: 'amber',
  PAID: 'brand',
  SETTLED: 'emerald',
  REFUNDED: 'slate',
  FAILED: 'rose',
  EXPIRED: 'slate',
}
