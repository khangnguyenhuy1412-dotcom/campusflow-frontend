import { describe, expect, it } from 'vitest'
import { assistantContextFromPath } from './studentAssistant'

describe('assistantContextFromPath', () => {
  it('knows listings and deals', () => {
    expect(assistantContextFromPath('/items/12')).toEqual({ itemId: 12 })
    expect(assistantContextFromPath('/exchanges/7')).toEqual({ exchangeId: 7 })
    expect(assistantContextFromPath('/users/3')).toEqual({})
  })
})
