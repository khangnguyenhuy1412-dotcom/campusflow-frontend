import { api } from './client'
import type { EscrowInfo, EscrowState } from './types'

export const escrowLabels: Record<EscrowState, string> = {
  CREATED: 'Chờ chuyển khoản', REPORTED: 'Chờ xác nhận tiền vào', CANCEL_REVIEW: 'Đã hủy · chờ đối soát',
  DECLINED: 'Chưa nhận được tiền', HELD: 'Đang giữ tiền', DELIVERED: 'Chờ người mua nhập mã',
  REVIEW: 'Cần kiểm tra bàn giao', WAITING: 'Chờ giải ngân', FROZEN: 'Đang giữ do khiếu nại',
  RELEASED: 'Đã giải ngân', REFUNDED: 'Đã hoàn ví', EXPIRED: 'Đã hết hạn',
}

export type EscrowRow = EscrowInfo & {
  paymentId: number; exchangeId: number; ref: string; title: string; buyer: string; seller: string
  amount: number; receipt: string | null; reference: string | null; checkedBy: number | null; closedAt: string | null
}

const admin = '/api/admin/finance/escrows'
export const escrowApi = {
  qr: (ref: string) => api<{ image: string }>('/api/payments/' + ref + '/qr'),
  report: (ref: string, receipt?: number) => api<void>('/api/payments/' + ref + '/report', { method: 'POST', query: { receipt } }),
  list: (page: number, state: string) => api<EscrowRow[]>(admin, { query: { page, state } }),
  check: (ref: string, received: boolean, reference: string, note: string) =>
    api<void>(admin + '/' + ref, { method: 'POST', body: { received, reference, note } }),
}
