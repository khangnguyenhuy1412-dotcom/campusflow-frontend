import { api } from './client'

export const states = {
  PENDING: 'Chờ duyệt', PROCESSING: 'Đang xử lý', REVIEW_REQUIRED: 'Cần tra soát',
  REJECTED: 'Đã từ chối', CANCELLED: 'Đã hủy', COMPLETED: 'Đã chi', FAILED: 'Chi thất bại',
}
export type State = keyof typeof states
export type BankInput = { bank: string; number: string; holder: string }
export type Bank = BankInput & { id: number; preferred: boolean }
export type Balance = { userId: number; name: string; available: number; held: number; funded: boolean }
export type Withdrawal = {
  id: number; userId: number; name: string; destination: string; amount: number; status: State
  operatorId: number | null; reference: string | null; note: string | null; created: string
}
export type Entry = {
  id: number; userId: number; actorId: number; withdrawalId: number | null; action: string; availableDelta: number
  heldDelta: number; availableAfter: number; heldAfter: number; detail: string; created: string
}
type History = { withdrawals: Withdrawal[]; events: Entry[] }
type Summary = { distributed: number; escrowHeld: number; funded: number; paid: number; available: number; held: number; pending: number; discrepancies: number }

const mine = '/api/users/me/wallet'
const admin = '/api/admin/finance'
const post = (path: string, body?: unknown) => api<void>(path, { method: 'POST', body })

export const walletApi = {
  member: (page: number) => api<History & { buying: number; selling: number; frozen: number; balance: Balance; banks: Bank[] }>(mine, { query: { page } }),
  dashboard: (page: number, state?: string, userId?: string) =>
    api<History & { wallets: Balance[]; summary: Summary }>(admin, { query: { page, state, userId } }),
  demo: () => post(mine + '/demo'),
  save: (body: BankInput, id?: number) => id
    ? api<void>(mine + '/banks/' + id, { method: 'PUT', body }) : post(mine + '/banks', body),
  remove: (id: number) => api<void>(mine + '/banks/' + id, { method: 'DELETE' }),
  prefer: (id: number) => post(mine + '/banks/' + id + '/default'),
  withdraw: (bankId: number, amount: string, key: string) => post(mine + '/withdrawals', { bankId, amount, key }),
  cancel: (id: number) => post(mine + '/withdrawals/' + id + '/cancel'),
  process: (id: number, status: State, note: string, reference: string) =>
    post(admin + '/withdrawals/' + id, { status, note, reference }),
}
