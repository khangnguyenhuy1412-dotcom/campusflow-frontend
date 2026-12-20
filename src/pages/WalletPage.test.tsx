import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FinancePage } from './FinancePage'
import { WalletPage } from './WalletPage'

const mock = vi.hoisted(() => ({ member: vi.fn(), dashboard: vi.fn(), withdraw: vi.fn(), cancel: vi.fn(), decide: vi.fn() }))
const user = vi.hoisted(() => ({ id: 7, fullName: 'Minh An', roles: ['ROLE_STUDENT'] }))
vi.mock('../api/wallet', async original => ({ ...await original<typeof import('../api/wallet')>(), walletApi: mock }))
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user }) }))

const account = { bankName: 'Vietcombank', accountNumber: '0123456789', accountHolder: 'MINH AN', updatedAt: '2026-12-01T00:00:00Z', usableFrom: '2026-12-01T00:00:00Z' }
const order = {
  id: 9, userId: 8, name: 'Lan', email: 'lan@hcmut.edu.vn', amount: 20000, destination: 'Vietcombank · 0123456789 · LAN',
  status: 'PROCESSING', operatorId: 7, reference: null, note: null, createdAt: '2026-12-18T10:00:00Z', updatedAt: '2026-12-18T10:00:00Z',
  riskFlags: ['NEW_ACCOUNT'], blockedReason: null,
}
const wallet = {
  balance: { available: 100000, held: 20000 }, incoming: 50000, payoutAccount: account, withdrawBlockedReason: null,
  minWithdrawal: 10000, maxWithdrawal: 50000000, withdrawals: [{ ...order, userId: 7 }], entries: [],
}
const dashboard = { summary: { walletsAvailable: 100000, walletsHeld: 20000, escrowHeld: 50000, pending: 0, processing: 1, paidOut: 0 }, withdrawals: [order] }

function show(admin = false) {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter>{admin ? <FinancePage /> : <WalletPage />}</MemoryRouter>
  </QueryClientProvider>)
}

describe('Ví CampusFlow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    user.roles = ['ROLE_STUDENT']
    mock.member.mockResolvedValue(wallet)
    mock.dashboard.mockResolvedValue(dashboard)
    mock.withdraw.mockResolvedValue({ id: 10 })
    mock.decide.mockResolvedValue(undefined)
  })

  it('kiểm tra hạn mức và xác nhận trước khi rút toàn bộ', async () => {
    show()
    fireEvent.click(await screen.findByText('Rút tiền'))
    fireEvent.change(screen.getByLabelText('Số tiền rút (VNĐ)'), { target: { value: '100001' } })
    expect(screen.getByText('Kiểm tra yêu cầu')).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Số tiền rút (VNĐ)'), { target: { value: '5000' } })
    expect(screen.getByText('Kiểm tra yêu cầu')).toBeDisabled()
    fireEvent.click(screen.getByText('Rút tất cả'))
    fireEvent.click(screen.getByText('Kiểm tra yêu cầu'))
    expect(mock.withdraw).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText(/Xác nhận rút/))
    await waitFor(() => expect(mock.withdraw).toHaveBeenCalledWith(100000, expect.any(String)))
  })

  it('không cho hủy khi admin đã bắt đầu chuyển khoản', async () => {
    show()
    expect(await screen.findByText('Đang chuyển khoản', { selector: 'span' })).toBeInTheDocument()
    expect(screen.queryByText('Hủy lệnh')).toBeNull()
  })

  it('chưa có tài khoản nhận thì mở form thêm tài khoản', async () => {
    mock.member.mockResolvedValueOnce({ ...wallet, payoutAccount: null, balance: { available: 0, held: 0 }, withdrawals: [] })
    show()
    const add = await screen.findByRole('button', { name: /Thêm ngân hàng/ })
    expect(add).toBeEnabled()
    fireEvent.click(add)
    expect(await screen.findByText('Tài khoản nhận tiền')).toBeInTheDocument()
  })

  it('khóa nút Rút tiền khi số dư dưới mức tối thiểu', async () => {
    mock.member.mockResolvedValueOnce({ ...wallet, balance: { available: 5000, held: 0 } })
    show()
    expect(await screen.findByRole('button', { name: /Rút tiền/ })).toBeDisabled()
  })

  it('không tải tài chính cho kiểm duyệt viên', () => {
    user.roles = ['ROLE_MODERATOR']
    show(true)
    expect(mock.dashboard).not.toHaveBeenCalled()
  })

  it('admin khác không thể xác nhận đã chuyển', async () => {
    user.roles = ['ROLE_ADMIN']
    mock.dashboard.mockResolvedValueOnce({ ...dashboard, withdrawals: [{ ...order, operatorId: 12 }] })
    show(true)
    expect(await screen.findByText('Đang chuyển khoản', { selector: 'span' })).toBeInTheDocument()
    expect(screen.queryByText('Xác nhận đã chuyển')).toBeNull()
  })

  it('người nhận lệnh ghi mã giao dịch ngân hàng khi đã chuyển', async () => {
    user.roles = ['ROLE_ADMIN']
    show(true)
    expect(await screen.findByText('Tài khoản mới tạo')).toBeInTheDocument()
    fireEvent.click(await screen.findByText('Xác nhận đã chuyển'))
    fireEvent.change(screen.getByLabelText('Mã giao dịch ngân hàng'), { target: { value: 'FT2412345' } })
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận đã chuyển ·/ }))
    await waitFor(() => expect(mock.decide).toHaveBeenCalledWith(9, 'COMPLETED', '', 'FT2412345'))
  })
})
