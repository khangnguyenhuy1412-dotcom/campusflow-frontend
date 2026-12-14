import type { ModerationAction, ReportReason, ReportStatus, ReportTargetType } from '../api/types'

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  SCAM: 'Lừa đảo',
  PROHIBITED_ITEM: 'Hàng cấm',
  INAPPROPRIATE: 'Nội dung không phù hợp',
  SPAM: 'Spam / quảng cáo',
  HARASSMENT: 'Quấy rối',
  COUNTERFEIT: 'Hàng giả / hàng nhái',
  FALSE_REVIEW: 'Đánh giá sai sự thật',
  REVIEW_EXTORTION: 'Đòi tiền để sửa đánh giá',
  OTHER: 'Lý do khác',
}

/** Reasons offered in the general report form; review-specific ones come from "Nhờ ban quản trị" on a review. */
export const USER_REPORT_REASONS: ReportReason[] = ['SCAM', 'PROHIBITED_ITEM', 'INAPPROPRIATE', 'SPAM', 'HARASSMENT', 'COUNTERFEIT', 'OTHER']

export const REPORT_TARGET_LABELS: Record<ReportTargetType, string> = {
  ITEM: 'Tin đăng',
  USER: 'Người dùng',
  REVIEW: 'Đánh giá',
  COMMENT: 'Bình luận',
}

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  OPEN: 'Chờ xử lý',
  RESOLVED: 'Đã xử lý',
  DISMISSED: 'Đã bỏ qua',
}

export const MODERATION_ACTION_LABELS: Record<ModerationAction, string> = {
  NONE: 'Không cần xử lý thêm',
  REMOVE_ITEM: 'Gỡ tin đăng',
  BAN_USER: 'Khóa tài khoản',
  HIDE_REVIEW: 'Ẩn đánh giá',
  HIDE_COMMENT: 'Ẩn bình luận',
}

/** Which actions make sense for each kind of report (the backend enforces the same rule). */
export const ACTIONS_FOR_TARGET: Record<ReportTargetType, ModerationAction[]> = {
  ITEM: ['REMOVE_ITEM', 'BAN_USER', 'NONE'],
  USER: ['BAN_USER', 'NONE'],
  REVIEW: ['HIDE_REVIEW', 'BAN_USER', 'NONE'],
  COMMENT: ['HIDE_COMMENT', 'BAN_USER', 'NONE'],
}

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  REPORT_RESOLVED: 'Xử lý báo cáo',
  REPORT_DISMISSED: 'Bỏ qua báo cáo',
  ITEM_REMOVED: 'Gỡ tin đăng',
  ITEM_RESTORED: 'Khôi phục tin',
  REVIEW_HIDDEN: 'Ẩn đánh giá',
  REVIEW_RESTORED: 'Khôi phục đánh giá',
  COMMENT_HIDDEN: 'Ẩn bình luận',
  COMMENT_RESTORED: 'Khôi phục bình luận',
  USER_BANNED: 'Khóa tài khoản',
  USER_UNBANNED: 'Mở khóa tài khoản',
  MODERATOR_GRANTED: 'Cấp quyền kiểm duyệt',
  MODERATOR_REVOKED: 'Thu hồi quyền kiểm duyệt',
  CATEGORY_CREATED: 'Tạo danh mục',
  CATEGORY_UPDATED: 'Sửa danh mục',
  CATEGORY_DELETED: 'Xóa danh mục',
  UNIVERSITY_CREATED: 'Thêm trường',
  UNIVERSITY_UPDATED: 'Sửa trường',
  UNIVERSITY_DELETED: 'Xóa trường',
  KEYWORD_ADDED: 'Thêm từ khóa cấm',
  KEYWORD_DELETED: 'Xóa từ khóa cấm',
  MEETUP_SPOT_ADDED: 'Thêm điểm hẹn',
  MEETUP_SPOT_DELETED: 'Xóa điểm hẹn',
  DISPUTE_RESOLVED: 'Quyết định khiếu nại',
  DEAL_CHAT_VIEWED: 'Xem tin nhắn giao dịch',
  DEAL_CANCELLED_BY_STAFF: 'Hủy giao dịch, hoàn tiền người mua',
  DEAL_COMPLETED_BY_STAFF: 'Hoàn tất giao dịch, chi cho người bán',
  PAYMENT_REFUNDED: 'Hoàn tiền thủ công',
  PAYMENT_RELEASED: 'Chi tiền thủ công',
  CASE_DECIDED: 'Quyết định vụ việc',
  REVIEW_THREAD_VIEWED: 'Xem tin nhắn về đánh giá',
  REVIEW_WEIGHT_REDUCED: 'Giảm trọng số đánh giá',
  REVIEW_WEIGHT_RESTORED: 'Khôi phục trọng số đánh giá',
}

export function isStaff(roles: string[] | undefined): boolean {
  return Boolean(roles?.some((role) => role === 'ROLE_ADMIN' || role === 'ROLE_MODERATOR'))
}

export function isAdmin(roles: string[] | undefined): boolean {
  return Boolean(roles?.includes('ROLE_ADMIN'))
}

export const DISPUTE_REASON_LABELS: Record<import('../api/types').DisputeReason, string> = {
  COUNTERFEIT: 'Hàng giả / hàng nhái',
  NOT_AS_DESCRIBED: 'Không đúng mô tả',
  DAMAGED: 'Bị hư hỏng',
  MISSING_PARTS: 'Thiếu phụ kiện',
  OTHER: 'Vấn đề khác',
}

export const DISPUTE_STATUS_LABELS: Record<import('../api/types').DisputeStatus, string> = {
  OPEN: 'Đang xem xét',
  RESOLVED_FOR_BUYER: 'Chấp nhận khiếu nại',
  RESOLVED_FOR_SELLER: 'Bác khiếu nại',
}
