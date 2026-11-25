import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/client'
import { errorMessage } from './errors'

describe('errorMessage', () => {
  it('translates known backend messages and fills in numbers', () => {
    expect(errorMessage(new ApiError(401, 'Invalid email or password'))).toBe('Email hoặc mật khẩu không đúng.')
    expect(errorMessage(new ApiError(400, 'Incorrect verification code, 3 attempts left'))).toBe('Mã không đúng, bạn còn 3 lần thử.')
    expect(errorMessage(new ApiError(409, 'You can bump this listing again in 5 hours'))).toBe('Bạn có thể đẩy tin này lại sau 5 giờ nữa.')
    expect(errorMessage(new ApiError(400, 'Your text contains a prohibited term ("ma túy"); please remove it'))).toBe(
      'Nội dung có từ không được phép ("ma túy"). Vui lòng sửa lại.',
    )
  })

  it('keeps unknown client errors as sent, so nothing is silently hidden', () => {
    expect(errorMessage(new ApiError(400, 'Some new validation rule'))).toBe('Some new validation rule')
  })

  it('never shows raw server errors', () => {
    expect(errorMessage(new ApiError(500, 'NullPointerException at ...'))).toBe('Máy chủ đang gặp sự cố, vui lòng thử lại sau.')
  })

  it('explains network failures', () => {
    expect(errorMessage(new TypeError('Failed to fetch'))).toBe('Không kết nối được máy chủ. Kiểm tra mạng của bạn.')
    expect(errorMessage('weird')).toBe('Đã có lỗi xảy ra, vui lòng thử lại.')
  })
})
