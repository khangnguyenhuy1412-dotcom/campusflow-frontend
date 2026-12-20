import type { PaymentStatus, PayoutRiskFlag } from '../api/types'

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

/** Rule-based warning signs on a transfer; the admin decides whether they matter. */
export const PAYOUT_RISK_LABELS: Record<PayoutRiskFlag, string> = {
  NEW_ACCOUNT: 'Tài khoản mới',
  BANK_ACCOUNT_CHANGED_RECENTLY: 'Vừa đổi số tài khoản',
  NOT_CONFIRMED_BY_BUYER: 'Người mua chưa tự xác nhận',
  QUICK_COMPLETION: 'Hoàn tất quá nhanh',
  OPEN_REPORTS: 'Đang bị báo cáo',
  LARGE_AMOUNT: 'Số tiền lớn',
}

export const PAYOUT_RISK_HINTS: Record<PayoutRiskFlag, string> = {
  NEW_ACCOUNT: 'Người nhận đăng ký chưa đến 14 ngày.',
  BANK_ACCOUNT_CHANGED_RECENTLY: 'Tài khoản ngân hàng đổi trong 7 ngày qua; kiểm tra tên chủ tài khoản.',
  NOT_CONFIRMED_BY_BUYER: 'Giao dịch tự hoàn tất, người mua không bấm "Đã nhận được đồ".',
  QUICK_COMPLETION: 'Thanh toán và hoàn tất trong vòng 30 phút; có thể là hai tài khoản của cùng một người.',
  OPEN_REPORTS: 'Người nhận đang có báo cáo chưa xử lý.',
  LARGE_AMOUNT: 'Từ 5.000.000 đ trở lên.',
}

