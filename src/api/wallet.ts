import { api } from './client'
import type { PayoutAccount } from './types'

export const states = {
  PENDING: 'Chờ duyệt', PROCESSING: 'Đang chuyển khoản', REVIEW_REQUIRED: 'Cần tra soát',
  REJECTED: 'Đã từ chối', CANCELLED: 'Đã hủy', COMPLETED: 'Đã chuyển', FAILED: 'Chuyển thất bại',
}
export type State = keyof typeof states
export type Balance = { available: number; held: number }
export type Withdrawal = {
  id: number; userId: number; name: string; email: string; amount: number; destination: string; status: State
  operatorId: number | null; reference: string | null; note: string | null; createdAt: string; updatedAt: string
  /** Admin view only: warning signs to check before transferring (never block by themselves). */
  riskFlags: string[] | null
  /** Admin view only: why the money cannot be sent yet (account locked, bank account removed...). */
  blockedReason: string | null
}
export type Entry = {
  id: number; action: string; availableDelta: number; heldDelta: number; availableAfter: number; heldAfter: number
  detail: string | null; paymentId: number | null; withdrawalId: number | null; createdAt: string
}
export type MemberWallet = {
  balance: Balance
  /** Sale money still held for deals in progress; it reaches the wallet when they end well. */
  incoming: number
  payoutAccount: PayoutAccount | null
  /** Why a withdrawal cannot be requested right now; null when it can. */
  withdrawBlockedReason: string | null
  minWithdrawal: number
  maxWithdrawal: number
  withdrawals: Withdrawal[]
  entries: Entry[]
}
export type FinanceSummary = {
  walletsAvailable: number; walletsHeld: number; escrowHeld: number; pending: number; processing: number; paidOut: number
}
export type Decision = 'PROCESSING' | 'REJECTED' | 'COMPLETED' | 'FAILED' | 'REVIEW_REQUIRED'

const mine = '/api/users/me/wallet'
const admin = '/api/admin/finance'

export const walletApi = {
  member: (page: number) => api<MemberWallet>(mine, { query: { page } }),
  withdraw: (amount: number, key: string) => api<{ id: number }>(mine + '/withdrawals', { method: 'POST', body: { amount, key } }),
  cancel: (id: number) => api<void>(`${mine}/withdrawals/${id}/cancel`, { method: 'POST' }),
  dashboard: (page: number, state?: State) => api<{ summary: FinanceSummary; withdrawals: Withdrawal[] }>(admin, { query: { page, state } }),
  decide: (id: number, status: Decision, note: string, reference: string) =>
    api<void>(`${admin}/withdrawals/${id}`, { method: 'POST', body: { status, note: note || null, reference: reference || null } }),
}
