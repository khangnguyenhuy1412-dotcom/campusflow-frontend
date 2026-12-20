import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminRewardsPage } from './AdminRewardsPage'
import { RewardsPage } from './RewardsPage'

const mock = vi.hoisted(() => ({ wallet: vi.fn(), redeem: vi.fn(), use: vi.fn(), preview: vi.fn(), configure: vi.fn() }))
vi.mock('../api/rewards', async (original) => ({ ...await original<typeof import('../api/rewards')>(), rewardsApi: mock }))
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user: { id: 7, fullName: 'Sinh viên' } }) }))

vi.mock('../api/endpoints', () => ({ usersApi: { profile: async () => ({ coverUrl: '/keep.jpg' }) } }))

function show(admin = false, route = '/me/rewards', client = new QueryClient()) {
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}>
    {admin ? <AdminRewardsPage /> : <RewardsPage />}
  </MemoryRouter></QueryClientProvider>)
}

const product = { code: 'OCEAN', name: 'Biển xanh', cost: 50, kind: 'FRAME', days: 14, enabled: true, minPartners: 1 }
const wallet = { earned: 100, spent: 0, pending: 20, grants: [], catalog: [product] }

describe('Phần thưởng', () => {
  beforeEach(() => vi.clearAllMocks())

  const owned = { ...product, state: 'OWNED', equipped: false, id: 1, expires: '2027-01-01' }
  const forest = { ...product, name: 'Rừng thông', code: 'FOREST', kind: 'THEME', cost: 0 }

  it.each([false, true])('opens inventory and refreshes both public rankings on frame changes (%s)', async equipped => {
    mock.wallet.mockResolvedValue({ ...wallet, grants: [{ ...owned, equipped }] })
    mock.use.mockResolvedValue(undefined)
    const client = new QueryClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    show(false, '/me/rewards?tab=owned', client)
    fireEvent.click(await screen.findByRole('button', { name: equipped ? 'Tháo' : 'Trang bị' }))
    await waitFor(() => expect(mock.use).toHaveBeenCalledWith(1, equipped ? 'REMOVE' : 'EQUIP'))
    for (const key of ['rewards', 'leaderboard', 'weekly-highlights']) {
      await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: [key] }))
    }
  })

  it('previews a combination without spending or changing equipment', async () => {
    mock.wallet.mockResolvedValue({ ...wallet, catalog: [product, forest, { ...forest, kind: 'BADGE', code: 'STAR', name: 'Phong độ ấn tượng' }] })
    show(false, '/me/rewards?tab=shop')
    fireEvent.click(await screen.findByRole('button', { name: 'Thử Biển xanh' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog.querySelector('.rf-OCEAN')).toBeInTheDocument()
    await waitFor(() => expect(dialog.querySelector('img')).toHaveAttribute('src', '/keep.jpg'))
    fireEvent.change(screen.getByLabelText('Ảnh bìa'), { target: { value: 'FOREST' } })
    fireEvent.change(screen.getByLabelText('Huy hiệu'), { target: { value: 'STAR' } })
    expect(dialog.querySelector('.rt-FOREST')).toBeInTheDocument()
    expect(dialog.querySelector('.profile-cover img')).toBeNull()
    expect(dialog.querySelector('.rb-STAR')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(mock.use).not.toHaveBeenCalled()
    expect(mock.redeem).not.toHaveBeenCalled()
  })

  it('shows the voucher limitation before spending points', async () => {
    mock.wallet.mockResolvedValue({ ...wallet, earned: 200, grants: [{ ...owned, ...forest }],
      catalog: [forest, { ...product, kind: 'PASS', code: 'PASS', name: 'Voucher', cost: 120 }] })
    show(false, '/me/rewards?tab=shop')
    fireEvent.click(await screen.findByText('Đổi với 120 điểm'))
    expect(screen.getByRole('dialog')).toHaveTextContent('Bạn đã có Rừng thông')
    expect(mock.redeem).not.toHaveBeenCalled()
  })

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

  it('hiển thị xem trước phần thưởng xếp hạng độc quyền kèm điều kiện và không có nút đổi điểm', async () => {
    const gold = { code: 'GOLD', name: 'Vương miện vàng', cost: 0, kind: 'FRAME', days: 7, enabled: true, minPartners: 2 }
    const leaf = { code: 'LEAF', name: 'Người trao xanh', cost: 0, kind: 'BADGE', days: 30, enabled: true, minPartners: 1 }
    mock.wallet.mockResolvedValue({ ...wallet, catalog: [product, gold, leaf] })
    show()
    fireEvent.click(await screen.findByText('Cửa hàng'))
    expect(screen.getByText('Bộ sưu tập danh dự tuần')).toBeInTheDocument()
    expect(screen.getByText('Vương miện vàng')).toBeInTheDocument()
    expect(screen.getByText(/Hạng 1 bảng Thành viên tích cực \(tuần\) \(tối thiểu 2 đối tác khác nhau\)/)).toBeInTheDocument()
    expect(screen.getByText('✦ Người trao xanh')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Đổi với/ })).toHaveLength(1)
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
