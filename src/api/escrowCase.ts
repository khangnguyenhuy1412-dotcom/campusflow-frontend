import { api } from './client'
import type { Dispute, EscrowState } from './types'

export type CaseRow = {
  paymentId: number; exchangeId: number; ref: string; title: string; buyer: string; seller: string
  buyerId: number; sellerId: number; amount: number; state: EscrowState; origin: 'REVIEW' | 'FROZEN'
  stage: string; claimedBy: number | null; buyerWaived: boolean; sellerWaived: boolean
  disputeId: number | null; verdict: Dispute['status'] | null
}
export type CaseDetail = {
  row: CaseRow; events: { at: string; actor: number | null; action: string; note: string | null }[]
  dispute: Dispute | null; evidence: Dispute['evidence']
}
const totals = {
  active: 'Đang mở', unanswered: 'Chờ người bán', evidence: 'Chờ bổ sung',
  proposed: 'Chờ duyệt đề xuất', reviews: 'Kiểm tra giao hàng', returns: 'Đang trả hàng', frozen: 'Tổng tiền giữ',
}
export const counters = Object.entries(totals) as [keyof typeof totals, string][]
type Queue = { totals: Record<keyof typeof totals, number>; rows: CaseRow[] }

const staff = '/api/moderation/escrow-cases'
const path = (id: number, team: boolean) => team ? staff + '/' + id : '/api/exchange-requests/' + id + '/escrow-case'
export const casesApi = {
  list: (page: number, closed: boolean) => api<Queue>(staff, { query: { page, closed: String(closed) } }),
  detail: async (id: number, team: boolean) => (await api<CaseDetail | undefined>(path(id, team))) ?? null,
  review: (id: number, action: string, note: string, confirmAmount?: number) =>
    api<void>(path(id, true), { method: 'POST', body: { action, note, confirmAmount } }),
  respond: (id: number, action: string, text: string) =>
    api<{ code: string | null }>(path(id, false), { method: 'POST', body: { action, text } }),
}

export const stages: Record<string, string> = {
  NEW: 'Chưa tiếp nhận', TAKEN: 'Đang xem xét', ASK_BUYER: 'Chờ người mua bổ sung',
  ASK_SELLER: 'Chờ người bán bổ sung', ASK_BOTH: 'Chờ cả hai bên bổ sung',
  PROPOSED: 'Chờ admin duyệt', RETURN: 'Chờ trả hàng', REFUSED: 'Cần xác minh trả hàng', DONE: 'Đã xử lý',
}
export const actions = {
  ASK_BUYER: 'Yêu cầu người mua bổ sung', ASK_SELLER: 'Yêu cầu người bán bổ sung', ASK_BOTH: 'Yêu cầu cả hai bổ sung',
  PROPOSE_BUYER: 'Đề xuất xử lý cho người mua', PROPOSE_SELLER: 'Đề xuất xử lý cho người bán',
  PAY_SELLER: 'Xác nhận đã giao và giải ngân cho người bán',
  NOT_DELIVERED: 'Xác nhận chưa giao và hoàn cho người mua',
  REQUIRE_RETURN: 'Yêu cầu trả hàng trước khi hoàn tiền',
  WAIVED_REFUND: 'Hoàn tiền theo đồng thuận miễn trả hàng',
  VERIFY_RETURN: 'Xác minh bằng chứng trả hàng và hoàn tiền',
}
export type Choice = keyof typeof actions
export function choices(row: CaseRow, admin: boolean): Choice[] {
  if (['NEW', 'DONE'].includes(row.stage)) return []
  const returning = ['RETURN', 'REFUSED'].includes(row.stage)
  const result: Choice[] = ['ASK_BUYER', 'ASK_SELLER', 'ASK_BOTH']
  if (!returning) result.push('PROPOSE_BUYER', 'PROPOSE_SELLER')
  if (!admin) return result
  if (!returning && row.verdict !== 'RESOLVED_FOR_BUYER') result.push('PAY_SELLER')
  if (row.verdict !== 'RESOLVED_FOR_SELLER') {
    if (!returning) {
      if (row.origin === 'REVIEW') result.push('NOT_DELIVERED')
      result.push('REQUIRE_RETURN')
    }
    if (row.sellerWaived && row.buyerWaived) result.push('WAIVED_REFUND')
    if (row.stage === 'REFUSED') result.push('VERIFY_RETURN')
  }
  return result
}
