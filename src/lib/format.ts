import type { ExchangeStatus, ItemCondition, ItemStatus, ItemType } from '../api/types'

const VND = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
const RELATIVE = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' })

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  GIVEAWAY: 'Cho tặng',
  EXCHANGE: 'Trao đổi',
  SALE: 'Bán',
}

export const CONDITION_LABELS: Record<ItemCondition, string> = {
  NEW: 'Mới',
  LIKE_NEW: 'Như mới',
  USED: 'Đã qua sử dụng',
  ACCEPTABLE: 'Còn dùng được',
}

export const STATUS_LABELS: Record<ItemStatus, string> = {
  AVAILABLE: 'Đang mở',
  IN_TRANSACTION: 'Đang giao dịch',
  COMPLETED: 'Đã trao đổi',
  HIDDEN: 'Đang ẩn',
  REMOVED: 'Đã bị gỡ',
  DELETED: 'Đã xóa',
}

/** "Miễn phí" for giveaways, "Trao đổi" for exchanges, the VND price for sales. */
export function priceLabel(type: ItemType, price: number): string {
  if (type === 'GIVEAWAY') return 'Miễn phí'
  if (type === 'EXCHANGE') return 'Trao đổi'
  return VND.format(price)
}

export function formatPrice(price: number): string {
  return VND.format(price)
}

/** "3 phút trước", "hôm qua", ... */
export function timeAgo(isoDate: string): string {
  const seconds = Math.round((new Date(isoDate).getTime() - Date.now()) / 1000)
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return RELATIVE.format(Math.round(seconds / size), unit)
  }
  return 'vừa xong'
}

export function formatRating(score: number | null, count: number): string {
  return score === null || count === 0 ? 'Chưa có đánh giá' : `${score.toFixed(1)}★ (${count})`
}

export const EXCHANGE_STATUS_LABELS: Record<ExchangeStatus, string> = {
  PENDING: 'Chờ phản hồi',
  ACCEPTED: 'Đã chấp nhận',
  REJECTED: 'Bị từ chối',
  CANCELLED: 'Đã hủy',
  COMPLETED: 'Hoàn tất',
}

/** The call-to-action wording depends on what the listing offers. */
export const REQUEST_ACTION_LABELS: Record<ItemType, string> = {
  SALE: 'Gửi yêu cầu mua',
  GIVEAWAY: 'Xin nhận món này',
  EXCHANGE: 'Đề nghị trao đổi',
}

export function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatTime(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
}

/** "22:35 ngày 16/12": time plus day, for deadlines a few days away. */
export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${formatTime(isoDate)} ngày ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`
}
