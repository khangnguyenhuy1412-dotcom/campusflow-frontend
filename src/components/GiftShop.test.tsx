import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GiftShop } from './GiftShop'

const mock = vi.hoisted(() => ({ mine: vi.fn(), redeem: vi.fn(), cancel: vi.fn() }))
vi.mock('../api/gifts', async (original) => ({ ...await original<typeof import('../api/gifts')>(), giftsApi: mock }))

const voucher = { id: 1, name: 'Voucher sách', description: null, cost: 50, stock: 2, perUserLimit: 1, minPartners: 3, enabled: true }
const cash = { ...voucher, id: 2, name: 'Tiền thưởng 100.000đ', cost: 200, minPartners: 5 }

function show(balance: number) {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter><GiftShop balance={balance} /></MemoryRouter>
  </QueryClientProvider>)
}

describe('Quà tặng đổi điểm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mock.mine.mockResolvedValue({ gifts: [voucher, cash], partners: 3, redemptions: [] })
    mock.redeem.mockResolvedValue({ id: 9 })
  })

  it('giải thích vì sao chưa đổi được và gửi ghi chú khi đổi', async () => {
    show(60)
    expect(await screen.findByText('Cần giao dịch với 5 người khác nhau (bạn có 3)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Đổi với 200 điểm' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Đổi với 50 điểm' }))
    fireEvent.change(screen.getByLabelText(/Ghi chú/), { target: { value: 'Chiều thứ 6' } })
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận đổi 50 điểm' }))
    await waitFor(() => expect(mock.redeem).toHaveBeenCalledWith(voucher, expect.any(String), 'Chiều thứ 6'))
  })

  it('chỉ cho hủy khi yêu cầu còn chờ duyệt và dẫn tới cuộc trò chuyện hỗ trợ', async () => {
    mock.mine.mockResolvedValueOnce({ gifts: [voucher], partners: 3, redemptions: [
      { id: 4, giftId: 1, giftName: 'Voucher sách', cost: 50, status: 'PROCESSING', ticketId: 12, createdAt: '2026-12-20T00:00:00Z', adminNote: null },
      { id: 3, giftId: 1, giftName: 'Voucher sách', cost: 50, status: 'PENDING', ticketId: null, createdAt: '2026-12-19T00:00:00Z', adminNote: null },
    ] })
    show(0)
    expect(await screen.findByText('Trao đổi với ban quản trị')).toHaveAttribute('href', '/support/12')
    expect(screen.getAllByRole('button', { name: 'Hủy yêu cầu' })).toHaveLength(1)
  })
})
