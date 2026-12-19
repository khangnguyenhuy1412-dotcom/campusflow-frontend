import { api } from './client'

export type Filter = 'ALL' | 'ALERT' | 'FOLLOW_UP'
export type AuditRow = {
  source: 'PAYMENT' | 'WITHDRAWAL' | 'WALLET'
  id: number
  ref: string
  bankRef: string | null
  exchangeId: number | null
  userId: number | null
  amount: number
  actual: number
  status: string
  state: string | null
  issue: string | null
  followUp: string | null
  updatedAt: string | null
}

export type AuditEntry = {
  action: string
  actor: number | null
  at: string
  note: string | null
  walletId: number | null
  delta: number | null
  heldDelta: number | null
  availableAfter: number | null
  heldAfter: number | null
  withdrawalId: number | null
}

export type Report = { total: number; alerts: number; pending: number; rows: AuditRow[] }
const url = '/api/admin/finance/audit'
export const auditApi = {
  report: (search: string, filter: Filter, page: number) =>
    api<Report>(url, { query: { search: search.trim().toUpperCase().replace(/^WD([0-9]+)$/, 'W-$1'), filter, page } }),
  timeline: (row: AuditRow, page: number) =>
    api<AuditEntry[]>(url + '/' + row.source + '/' + row.id, { query: { page } }),
}
