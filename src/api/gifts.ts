import { api } from './client'

export type Gift = {
  id: number; name: string; description: string | null; cost: number
  /** null: unlimited */
  stock: number | null
  /** Redemptions allowed per student per 30 days */
  perUserLimit: number
  /** Distinct people the student must have finished verified deals with */
  minPartners: number
  enabled: boolean
}
export type GiftInput = Omit<Gift, 'id'>
export type RedemptionStatus = 'PENDING' | 'PROCESSING' | 'DELIVERED' | 'REJECTED' | 'CANCELLED'
export type Redemption = {
  id: number; giftId: number; giftName: string; userId: number; userName: string; userEmail: string
  userPhone: string | null; cost: number; status: RedemptionStatus; userNote: string | null; adminNote: string | null
  handledBy: number | null; ticketId: number | null; createdAt: string; updatedAt: string
}

export const redemptionStates: Record<RedemptionStatus, string> = {
  PENDING: 'Chờ duyệt', PROCESSING: 'Đang chuẩn bị quà', DELIVERED: 'Đã trao', REJECTED: 'Bị từ chối', CANCELLED: 'Đã hủy',
}

const mine = '/api/users/me/gifts'
const admin = '/api/admin/gifts'

export const giftsApi = {
  mine: () => api<{ gifts: Gift[]; partners: number; redemptions: Redemption[] }>(mine),
  redeem: (gift: Gift, key: string, note: string) =>
    api<{ id: number }>(mine + '/redeem', { method: 'POST', body: { giftId: gift.id, price: gift.cost, key, note: note || null } }),
  cancel: (id: number) => api<void>(`${mine}/redemptions/${id}/cancel`, { method: 'POST' }),
  admin: (status?: RedemptionStatus, page = 0) =>
    api<{ waiting: number; gifts: Gift[]; redemptions: Redemption[] }>(admin, { query: { status, page } }),
  create: (input: GiftInput) => api<{ id: number }>(admin, { method: 'POST', body: input }),
  update: (id: number, input: GiftInput) => api<void>(`${admin}/${id}`, { method: 'PUT', body: input }),
  decide: (id: number, status: 'PROCESSING' | 'DELIVERED' | 'REJECTED', note: string) =>
    api<void>(`${admin}/redemptions/${id}`, { method: 'POST', body: { status, note: note || null } }),
}
