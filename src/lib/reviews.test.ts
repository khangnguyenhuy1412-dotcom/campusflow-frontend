import { describe, expect, it } from 'vitest'
import type { Review } from '../api/types'
import { reviewEditRules, reviewInputProblem } from './reviews'

const base = { rating: 3, editsLeft: 2, hidden: false, lowerableUntil: null } as unknown as Review

describe('reviewInputProblem', () => {
  it('accepts 3+ stars without a reason', () => {
    expect(reviewInputProblem(4, '', null)).toBeNull()
  })

  it('asks for a reason and an explanation for 1-2 stars', () => {
    expect(reviewInputProblem(1, 'Rất tệ, không như mô tả chút nào', null)).toMatch(/chọn vấn đề/)
    expect(reviewInputProblem(2, 'tệ', 'RUDE')).toMatch(/20 ký tự/)
    expect(reviewInputProblem(2, 'Đến trễ 1 tiếng mà không báo trước', 'NO_SHOW')).toBeNull()
  })
})

describe('reviewEditRules', () => {
  it('only allows raising once the first day is over', () => {
    expect(reviewEditRules(base)).toEqual({ canEdit: true, canLower: false, minRating: 3 })
  })

  it('allows lowering inside the window', () => {
    const fresh = { ...base, lowerableUntil: new Date(Date.now() + 60_000).toISOString() }
    expect(reviewEditRules(fresh).minRating).toBe(1)
  })

  it('blocks editing without edits left', () => {
    expect(reviewEditRules({ ...base, editsLeft: 0 }).canEdit).toBe(false)
  })
})
