import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WalletPage } from './WalletPage'

const mock = vi.hoisted(() => ({
  member: vi.fn(), withdraw: vi.fn(), save: vi.fn(),
}))
const user = vi.hoisted(() => ({ id: 7, roles: ['ROLE_STUDENT'] }))
vi.mock('../api/wallet', async original => ({ ...await original<typeof import('../api/wallet')>(), walletApi: mock }))
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user }) }))

const bank = { id: 3, number: 'SIM-1234', preferred: true, holder: 'Minh An', bank: 'Campus Bank' }
const order = { id: 9, userId: 8, destination: 'Campus Bank · SIM-1234 · Minh An', amount: 20000, status: 'PROCESSING', operatorId: 7, created: '2026-12-18T10:00:00Z' }
const data = { balance: { available: 100000, held: 20000, funded: true }, banks: [bank], withdrawals: [order], events: [] }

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
    mock.withdraw.mockResolvedValue(undefined)
  })

  it('kiểm tra hạn mức và xác nhận trước khi rút toàn bộ', async () => {
    show()
    fireEvent.click(await screen.findByText('Rút tiền'))
    fireEvent.change(screen.getByLabelText('Số tiền rút (VNĐ)'), { target: { value: '100001' } })
    expect(screen.getByText('Kiểm tra yêu cầu')).toBeDisabled()
    fireEvent.click(screen.getByText('Rút tất cả'))
    fireEvent.click(screen.getByText('Kiểm tra yêu cầu'))
    expect(mock.withdraw).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText(/Xác nhận rút/))
    await waitFor(() => expect(mock.withdraw).toHaveBeenCalledWith(3, '100000', expect.any(String)))
  })

  it('không hủy khi admin đã tiếp nhận và không hiển thị tiền mẫu lần hai', async () => {
    show()
    expect(await screen.findByText('Đang xử lý', { selector: 'span' })).toBeInTheDocument()
    expect(screen.queryByText('Hủy yêu cầu')).toBeNull()
    expect(screen.queryByText(/Nhận 500/)).toBeNull()
    fireEvent.click(screen.getByText('Ngân hàng'))
    fireEvent.click(screen.getByText('Sửa'))
    expect(screen.getByDisplayValue('1234')).toBeInTheDocument()
  })
})
