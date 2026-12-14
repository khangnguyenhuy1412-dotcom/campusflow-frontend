import type { LowRatingReason, Review, ReviewDealKind, ReviewMediationReason } from '../api/types'

/** A 1-2 star review must say this much about what went wrong (same rule as the backend). */
export const MIN_LOW_RATING_COMMENT = 20

export const LOW_RATING_REASON_LABELS: Record<LowRatingReason, string> = {
  NO_SHOW: 'Không đến hẹn',
  NOT_AS_DESCRIBED: 'Đồ không đúng mô tả',
  DAMAGED_OR_FAKE: 'Đồ hỏng / hàng giả',
  UNRESPONSIVE: 'Không trả lời, khó liên lạc',
  RUDE: 'Thái độ không tốt',
  PAYMENT_ISSUE: 'Vấn đề thanh toán',
  OTHER: 'Lý do khác',
}

export const DEAL_KIND_LABELS: Record<ReviewDealKind, string> = {
  VIA_CAMPUSFLOW: 'Thanh toán qua CampusFlow',
  IN_PERSON: 'Giao dịch trực tiếp',
  UNCONFIRMED: 'Chưa xác nhận nhận đồ',
}

/** Shown next to the deal kind so people understand why some reviews count more. */
export const DEAL_KIND_HINTS: Record<ReviewDealKind, string> = {
  VIA_CAMPUSFLOW: 'Tính đủ điểm vì tiền đi qua CampusFlow, khó làm giả.',
  IN_PERSON: 'Tính một nửa điểm vì không có thanh toán xác minh.',
  UNCONFIRMED: 'Tính một phần tư điểm vì người nhận chưa xác nhận.',
}

export const MEDIATION_REASON_LABELS: Record<ReviewMediationReason, string> = {
  FALSE_REVIEW: 'Đánh giá sai sự thật',
  EXTORTION: 'Bị đòi tiền / quà để sửa đánh giá',
  HARASSMENT: 'Bị quấy rối vì đánh giá',
  OTHER: 'Cần ban quản trị hòa giải',
}

/** Complaints about the item itself; the receiver should have reported a problem before confirming. */
export function isAboutTheItem(reason: LowRatingReason | null): boolean {
  return reason === 'NOT_AS_DESCRIBED' || reason === 'DAMAGED_OR_FAKE'
}

/** What the writer of a review may still do with it. */
export function reviewEditRules(review: Review, now = Date.now()) {
  const canEdit = review.editsLeft > 0 && !review.hidden
  const canLower = canEdit && review.lowerableUntil !== null && new Date(review.lowerableUntil).getTime() > now
  return { canEdit, canLower, minRating: canLower ? 1 : review.rating }
}

/** Client-side check matching the backend: returns a Vietnamese message or null when the input is fine. */
export function reviewInputProblem(rating: number, comment: string, reason: LowRatingReason | null): string | null {
  if (rating > 2) return null
  if (!reason) return 'Hãy chọn vấn đề bạn gặp phải.'
  if (comment.trim().length < MIN_LOW_RATING_COMMENT) {
    return `Hãy giải thích ít nhất ${MIN_LOW_RATING_COMMENT} ký tự để người kia hiểu và có thể sửa sai.`
  }
  return null
}
