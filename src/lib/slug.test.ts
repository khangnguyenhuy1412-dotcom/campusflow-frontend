import { describe, expect, it } from 'vitest'
import { slugify } from './slug'

describe('slugify', () => {
  it('removes Vietnamese accents, including đ', () => {
    expect(slugify('Đồ điện tử')).toBe('do-dien-tu')
    expect(slugify('Giáo trình & Sách tham khảo')).toBe('giao-trinh-sach-tham-khao')
  })

  it('collapses separators and trims dashes, so the result matches the backend pattern', () => {
    const slug = slugify('  --Xe đạp,   xe máy!! ')
    expect(slug).toBe('xe-dap-xe-may')
    expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('returns an empty string when nothing usable is left', () => {
    expect(slugify('!!!')).toBe('')
  })
})
