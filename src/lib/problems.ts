import type { DealProblemReason } from '../api/types'

/** Why a deal was reported to the team. */
export const DEAL_PROBLEM_LABELS: Record<DealProblemReason, string> = {
  NO_SHOW: 'Không đến hẹn',
  NOT_AS_DESCRIBED: 'Đồ không đúng mô tả',
  WANT_REFUND: 'Muốn hủy và nhận lại tiền',
  WRONG_AMOUNT: 'Chuyển nhầm số tiền',
  NOT_RECEIVED: 'Chưa nhận được hàng',
  DAMAGED_IN_TRANSIT: 'Hàng hư hỏng khi vận chuyển',
  WRONG_ITEM: 'Gửi sai món',
  BAD_FAITH: 'Bên kia cố tình phá giao dịch',
  RETURN_MISMATCH: 'Hàng trả về không đúng',
  OTHER: 'Vấn đề khác',
}
