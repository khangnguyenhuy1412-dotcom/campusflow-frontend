import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './client'

describe('api', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('treats a 200 with an empty body (a void Spring endpoint) as success', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 200 })))
    await expect(api<void>('/api/admin/finance/withdrawals/2', { method: 'POST', body: { status: 'PROCESSING' } })).resolves.toBeUndefined()
  })

  it('still parses a JSON body', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ id: 7 }), { status: 200 })))
    await expect(api<{ id: number }>('/api/items/7', { auth: false })).resolves.toEqual({ id: 7 })
  })
})
