import { api } from './client'

export type Product = {
  code: string; name: string; cost: number; days: number; enabled: boolean; minPartners: number
  kind: 'FRAME' | 'THEME' | 'PROMO' | 'PASS' | 'BADGE'
}
export type Grant = Pick<Product, 'code' | 'kind' | 'name' | 'cost'> & {
  id: number; owner: string; userId: number; origin: string; equipped: boolean; expires: string
  state: 'READY' | 'OWNED' | 'USED' | 'REVOKED' | 'EXPIRED'; reason: string | null; revocable: boolean
}
type Wallet = { earned: number; pending: number; spent: number; grants: Grant[]; catalog: Product[] }
type Preview = {
  week: string; opens: string; approved: boolean; hold: string | null; hash: string; catalog: Product[]
  winners: { userId: number; name: string; board: string; rank: number; score: number; product: Product; quantity: number; partners: number }[]
}
const mine = '/api/users/me/rewards'
const admin = '/api/admin/rewards'
export const rewardsApi = {
  wallet: () => api<Wallet>(mine),
  profile: (id: number) => api<string[]>('/api/rewards/profile/' + id, { auth: false }),
  showcase: () => api<{ id: number; title: string; code: string }[]>('/api/rewards/showcase'),
  redeem: (p: Product, key: string) => api<void>(mine + '/redeem', { method: 'POST', query: { code: p.code, price: p.cost, key } }),
  use: (id: number, action: string, item?: number) => api<void>(mine + '/' + id, { method: 'POST', query: { action, item } }),
  preview: (week?: string) => api<Preview>(admin, { query: { week: week || undefined } }),
  approve: ({ week, hash }: Preview) => api<void>(admin + '/approve', { method: 'POST', query: { week, hash } }),
  history: (page: number) => api<Grant[]>(admin + '/history', { query: { page } }),
  revoke: (id: number, reason: string) => api<void>(admin + '/' + id + '/revoke', { method: 'POST', body: { reason } }),
  configure: ({ code, days, enabled, cost, minPartners }: Product) => api<void>(admin + '/catalog/' + code, { method: 'PUT', query: { days, cost, enabled, minPartners } }),
}
export const states = { READY: 'Chờ nhận', OWNED: 'Đã nhận', REVOKED: 'Đã thu hồi', EXPIRED: 'Hết hạn', USED: 'Đã dùng' }
export const kinds = { FRAME: 'Khung ảnh', THEME: 'Chủ đề hồ sơ', PROMO: 'Giới thiệu tin', PASS: 'Voucher nội bộ', BADGE: 'Huy hiệu giới hạn' }
