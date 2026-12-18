import { api } from './client'

export type Balance = { userId: number; name: string; available: number; held: number; funded: boolean }
export type Entry = {
  id: number; userId: number; actorId: number; withdrawalId: number | null; action: string; availableDelta: number
  heldDelta: number; availableAfter: number; heldAfter: number; detail: string; created: string
}

const mine = '/api/users/me/wallet'
const post = (path: string, body?: unknown) => api<void>(path, { method: 'POST', body })

export const walletApi = {
  member: (page: number) => api<{ balance: Balance; events: Entry[] }>(mine, { query: { page } }),
  demo: () => post(mine + '/demo'),
}
