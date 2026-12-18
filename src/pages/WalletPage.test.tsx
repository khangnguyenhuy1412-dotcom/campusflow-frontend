import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WalletPage } from './WalletPage'

const mock = vi.hoisted(() => ({
  member: vi.fn(),
}))
const user = vi.hoisted(() => ({ id: 7, roles: ['ROLE_STUDENT'] }))
vi.mock('../api/wallet', async original => ({ ...await original<typeof import('../api/wallet')>(), walletApi: mock }))
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user }) }))

const data = { balance: { available: 100000, held: 0, funded: true }, events: [] }

function show() {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter><WalletPage /></MemoryRouter>
  </QueryClientProvider>)
}

describe('Ví thử nghiệm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    user.roles = ['ROLE_STUDENT']
    mock.member.mockResolvedValue(data)
  })

  it('không hiển thị tiền mẫu lần hai', async () => {
    show()
    expect(await screen.findByText('Ví của tôi')).toBeInTheDocument()
    expect(screen.queryByText(/Nhận 500/)).toBeNull()
  })
})
