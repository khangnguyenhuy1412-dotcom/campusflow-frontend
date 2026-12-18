import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AdminRewardsPage } from './AdminRewardsPage'
import { RewardsPage } from './RewardsPage'

const mock = vi.hoisted(() => ({ wallet: vi.fn(), redeem: vi.fn(), use: vi.fn(), preview: vi.fn(), configure: vi.fn() }))
vi.mock('../api/rewards', async (original) => ({ ...await original<typeof import('../api/rewards')>(), rewardsApi: mock }))
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user: { id: 7, fullName: 'Sinh viên' } }) }))

function show(admin = false) {
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>
    {admin ? <AdminRewardsPage /> : <RewardsPage />}
  </MemoryRouter></QueryClientProvider>)
}

const product = { code: 'OCEAN', name: 'Biển xanh', cost: 50, kind: 'FRAME', days: 14, enabled: true, minPartners: 1 }
const wallet = { earned: 100, spent: 0, pending: 20, grants: [], catalog: [product] }

describe('Phần thưởng', () => {
  it('chỉ đổi sau xác nhận và có mã chống lặp', async () => {
    mock.wallet.mockResolvedValue(wallet)
    show()
    fireEvent.click(await screen.findByText('Cửa hàng'))
    fireEvent.click(screen.getByText('Đổi với 50 điểm'))
    expect(mock.redeem).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Xác nhận đổi 50 điểm'))
    await waitFor(() => expect(mock.redeem).toHaveBeenCalledWith(product, expect.any(String)))
  })

  it('không dùng điểm đang chờ hoặc đã tiêu', async () => {
    mock.wallet.mockResolvedValue({ ...wallet, spent: 60 })
    show()
    fireEvent.click(await screen.findByText('Cửa hàng'))
    expect(screen.getByText('Đổi với 50 điểm')).toBeDisabled()
  })

  it('không cho chốt khi còn khiếu nại và lưu danh mục đúng giá', async () => {
    mock.preview.mockResolvedValue({ week: '2026-12-07', opens: '2026-12-17T00:00:00Z', hold: 'Có khiếu nại', winners: [], catalog: [product] })
    show(true)
    expect(await screen.findByText('Chốt kỳ và cấp thưởng')).toBeDisabled()
    fireEvent.click(screen.getByText('Danh mục'))
    fireEvent.change(screen.getByLabelText('Giá điểm'), { target: { value: '75' } })
    fireEvent.click(screen.getByText('Lưu'))
    await waitFor(() => expect(mock.configure).toHaveBeenCalledWith({ ...product, cost: 75 }))
  })
})
