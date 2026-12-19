import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PaymentPanel } from '../components/PaymentPanel'
import { paymentsApi } from '../api/endpoints'
import type { ExchangeRequest, Payment, EscrowInfo } from '../api/types'
import { EscrowCheckout } from '../components/EscrowCheckout'
import { AdminEscrows } from '../components/AdminEscrows'

const api = vi.hoisted(() => ({ qr: vi.fn(), report: vi.fn(), list: vi.fn(), check: vi.fn() }))
vi.mock('../api/escrow', async original => ({ ...await original<typeof import('../api/escrow')>(), escrowApi: api }))
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user: { id: 99, roles: ['ROLE_ADMIN'] } }) }))

const info: EscrowInfo = { state: 'CREATED', reportedAt: null, deliveredAt: null, releaseAt: null, note: null }
const payment: Payment = {
  id: 1, exchangeRequestId: 2, itemId: 3, itemTitle: 'Giáo trình', amount: 120000,
  provider: 'MOCK', status: 'PENDING', txnRef: 'CFTEST', payer: true, payerName: 'An', payeeName: 'Bình',
  checkoutUrl: null, createdAt: '', expiresAt: '', paidAt: null, closedAt: null,
}
const inspect = vi.fn()
function show(state: EscrowInfo['state'] | 'ADMIN', seconds = 300, payer = true) {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter>{state === 'ADMIN' ? <AdminEscrows inspect={inspect} /> :
      <EscrowCheckout payment={{ ...payment, payer }} info={{ ...info, state }} seconds={seconds} />}
    </MemoryRouter>
  </QueryClientProvider>)
}

describe('Trung gian mô phỏng', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.qr.mockResolvedValue({ image: 'data:image/png;base64,dGVzdA==' })
    api.report.mockResolvedValue(undefined)
    api.check.mockResolvedValue(undefined)
    api.list.mockResolvedValue([{ ...info, paymentId: 1, exchangeId: 2, ref: 'CFTEST', state: 'REPORTED', amount: 120000 }])
  })

  it('mở đối soát theo mã giao dịch mà không duyệt tiền', async () => {
    show('ADMIN')
    fireEvent.click(await screen.findByRole('button', { name: 'Đối soát giao dịch' }))
    expect(inspect).toHaveBeenCalledWith('CFTEST')
    expect(api.check).not.toHaveBeenCalled()
  })

  it('chỉ gửi báo chuyển khoản, không tự ghi nhận tiền', async () => {
    show('CREATED')
    expect(await screen.findByAltText(/Mã QR mô phỏng/)).toBeInTheDocument()
    fireEvent.click(screen.getByText('Tôi đã chuyển khoản'))
    await waitFor(() => expect(api.report).toHaveBeenCalledWith('CFTEST', undefined))
    expect(api.check).not.toHaveBeenCalled()
  })

  it.each([['CREATED', 0, true], ['CREATED', 30, false], ['REPORTED', 30, true], ['FROZEN', 30, true]] as const)(
    'chặn báo tiền sai điều kiện %s %s %s', (state, seconds, payer) => {
      show(state, seconds, payer)
      expect(screen.queryByText('Tôi đã chuyển khoản')).toBeNull()
      expect(api.qr).not.toHaveBeenCalled()
    })

  it('admin phải xác nhận lại với mã thu', async () => {
    show('ADMIN')
    fireEvent.click(await screen.findByText('Đã nhận đủ'))
    expect(api.check).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Mã thu mô phỏng'), { target: { value: 'SIM-0001' } })
    fireEvent.click(screen.getByText(/Xác nhận nhận đủ/))
    await waitFor(() => expect(api.check).toHaveBeenCalledWith('CFTEST', true, 'SIM-0001', ''))
  })

  it('chưa giải ngân khi người mua đã xác nhận nhưng chưa hết 72 giờ', async () => {
    const spy = vi.spyOn(paymentsApi, 'latest').mockResolvedValue({
      ...payment, status: 'PAID', escrow: { ...info, state: 'WAITING', releaseAt: '2026-12-25T10:00:00Z' },
    })
    try {
      const request = { id: 2, item: { itemType: 'SALE', price: 120000 }, status: 'COMPLETED' } as ExchangeRequest
      render(<QueryClientProvider client={new QueryClient()}>
        <MemoryRouter><PaymentPanel request={request} isBuyer={false} /></MemoryRouter>
      </QueryClientProvider>)
      expect(await screen.findByText('Chờ giải ngân')).toBeInTheDocument()
      expect(screen.getByText(/Dự kiến giải ngân từ/)).toBeInTheDocument()
      expect(screen.queryByText(/Tiền đã được chuyển/)).toBeNull()
    } finally { spy.mockRestore() }
  })

  it('không tạo lệnh chuyển tiền khi chọn thanh toán trực tiếp', async () => {
    const spy = vi.spyOn(paymentsApi, 'latest').mockResolvedValue(undefined)
    const start = vi.spyOn(paymentsApi, 'start').mockResolvedValue(payment)
    try {
      const request = { id: 2, item: { itemType: 'SALE', price: 120000 }, status: 'ACCEPTED' } as ExchangeRequest
      render(<QueryClientProvider client={new QueryClient()}>
        <MemoryRouter><PaymentPanel request={request} isBuyer /></MemoryRouter>
      </QueryClientProvider>)
      fireEvent.click(await screen.findByText('Trả trực tiếp khi gặp'))
      expect(screen.getByText(/Giao dịch không đi qua ví/)).toBeInTheDocument()
      expect(start).not.toHaveBeenCalled()
    } finally { spy.mockRestore(); start.mockRestore() }
  })
})
