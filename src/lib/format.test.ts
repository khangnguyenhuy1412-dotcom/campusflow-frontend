import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatRating, priceLabel, timeAgo } from './format'

describe('priceLabel', () => {
  it('shows giveaways as free and exchanges by name, whatever the stored price', () => {
    expect(priceLabel('GIVEAWAY', 0)).toBe('Miễn phí')
    expect(priceLabel('EXCHANGE', 120000)).toBe('Trao đổi')
  })

  it('formats sale prices in Vietnamese dong without decimals', () => {
    // Intl uses a non-breaking space before the currency sign
    expect(priceLabel('SALE', 450000).replace(/\s/g, ' ')).toBe('450.000 ₫')
  })
})

describe('timeAgo', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-26T12:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('says "just now" for the last minute', () => {
    expect(timeAgo('2026-11-26T11:59:30Z')).toBe('vừa xong')
  })

  it('uses the largest fitting unit', () => {
    expect(timeAgo('2026-11-26T11:55:00Z')).toBe('5 phút trước')
    expect(timeAgo('2026-11-26T09:00:00Z')).toBe('3 giờ trước')
    // Casing comes from the browser's ICU data ("Hôm qua" or "hôm qua")
    expect(timeAgo('2026-11-25T12:00:00Z').toLowerCase()).toBe('hôm qua')
    expect(timeAgo('2026-11-12T12:00:00Z')).toBe('2 tuần trước')
  })
})

describe('formatRating', () => {
  it('hides the score until someone has reviewed', () => {
    expect(formatRating(null, 0)).toBe('Chưa có đánh giá')
    expect(formatRating(4.5, 0)).toBe('Chưa có đánh giá')
  })

  it('shows one decimal and the number of reviews', () => {
    expect(formatRating(4.25, 8)).toBe('4.3★ (8)')
  })
})
