import { ApiError } from '../api/client'

/**
 * The backend returns English messages; the most common ones are shown in Vietnamese here.
 * Unknown messages fall back to the backend text, so nothing is ever silently hidden.
 */
const TRANSLATIONS: [RegExp, string][] = [
  [/Invalid email or password/i, 'Email hoặc mật khẩu không đúng.'],
  [/Account is disabled/i, 'Tài khoản đã bị khóa. Kiểm tra email để biết lý do.'],
  [/register with your student email/i, 'Vui lòng đăng ký bằng email sinh viên (đuôi .edu.vn).'],
  [/Email is already registered/i, 'Email này đã được đăng ký.'],
  [/Email is already verified/i, 'Email đã được xác thực trước đó.'],
  [/Incorrect verification code, (\d+) attempt/i, 'Mã không đúng, bạn còn $1 lần thử.'],
  [/Incorrect verification code/i, 'Mã không đúng. Hãy yêu cầu mã mới.'],
  [/code is invalid or expired/i, 'Mã không hợp lệ hoặc đã hết hạn. Hãy yêu cầu mã mới.'],
  [/Please wait (\d+) seconds/i, 'Vui lòng đợi $1 giây rồi thử lại.'],
  [/Too many requests/i, 'Bạn thao tác quá nhanh, vui lòng thử lại sau.'],
  [/Authentication is required|Invalid or expired access token/i, 'Vui lòng đăng nhập để tiếp tục.'],
  [/do not have permission/i, 'Bạn không có quyền thực hiện thao tác này.'],
  [/closed for comments/i, 'Tin này không còn nhận bình luận.'],
  [/cannot contact this user/i, 'Bạn không thể tương tác với người dùng này.'],
  [/HEIC photos are not supported/i, 'Ảnh HEIC chưa được hỗ trợ, hãy chọn ảnh JPEG/PNG.'],
  [/Item not found|Comment not found/i, 'Không tìm thấy nội dung này (có thể đã bị ẩn hoặc xóa).'],
]

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    for (const [pattern, translation] of TRANSLATIONS) {
      const match = error.message.match(pattern)
      if (match) return translation.replace('$1', match[1] ?? '')
    }
    if (error.status >= 500) return 'Máy chủ đang gặp sự cố, vui lòng thử lại sau.'
    return error.message
  }
  if (error instanceof TypeError) return 'Không kết nối được máy chủ. Kiểm tra mạng của bạn.'
  return 'Đã có lỗi xảy ra, vui lòng thử lại.'
}
