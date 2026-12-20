import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Rankings } from '../api/leaderboard'
import { WeeklyHighlights, WeeklyTitles } from '../components/WeeklyHighlights'
import { LeaderboardPage } from './LeaderboardPage'

const state = vi.hoisted(() => ({
  board: vi.fn(),
  titles: vi.fn(),
  user: null as { id: number } | null,
}))

vi.mock('../api/leaderboard', () => ({ leaderboardApi: { board: state.board, titles: state.titles } }))
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user: state.user }) }))
vi.mock('../api/endpoints', () => ({
  catalogApi: { universities: async () => [{ id: 22, shortName: 'UIT', name: 'Đại học Công nghệ Thông tin' }] },
}))

function sample(): Rankings {
  const entries = Array.from({ length: 10 }, (_, i) => ({
    rank: i + 1, change: 1, newcomer: false, userId: i + 1, fullName: 'Bạn ' + (i + 1),
    university: 'UIT', avatarUrl: null, score: 120 - i, recipients: 2,
  }))
  return {
    start: '2026-12-13T17:00:00Z', end: '2026-12-20T17:00:00Z', refreshedAt: '2026-12-14T18:30:00Z',
    total: 88, entries, me: { ...entries[0], userId: 80, rank: 65, score: 12 },
  }
}

function show(content = <LeaderboardPage />) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter>{content}</MemoryRouter></QueryClientProvider>)
}

describe('Bảng xếp hạng cộng đồng', () => {
  beforeEach(() => {
    state.user = null
    state.board.mockReset().mockResolvedValue(sample())
  })

  it('hiện 10 vị trí và liên kết tới hồ sơ, ẩn hạng cá nhân khi là khách', async () => {
    show()
    expect((await screen.findByText('Bạn 1')).closest('a')).toHaveAttribute('href', '/users/1')
    expect(screen.getAllByRole('link')).toHaveLength(10)
    expect(screen.queryByText('Hạng của bạn')).not.toBeInTheDocument()
    expect(screen.getByText(/14[-/]12 – 20[-/]12/)).toBeInTheDocument()
  })

  it('giữ thứ hạng ngoài top và gửi đúng các lựa chọn', async () => {
    state.user = { id: 80 }
    show()
    expect(await screen.findByText('#65')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Đại sứ cộng đồng' }))
    fireEvent.click(screen.getByText('Tháng này'))
    fireEvent.change(screen.getByLabelText('Trường đại học'), { target: { value: '22' } })
    fireEvent.change(screen.getByLabelText('Số vị trí'), { target: { value: '50' } })
    await waitFor(() => expect(state.board).toHaveBeenLastCalledWith(
      { board: 'COMMUNITY', period: 'MONTH', limit: 50, universityId: 22 }, true,
    ))
    expect((await screen.findAllByText('2 người nhận')).length).toBeGreaterThan(1)
    fireEvent.click(screen.getByText('Giao dịch nổi bật'))
    expect(await screen.findByText(/Tính cho cả hai bên/)).toBeInTheDocument()
  })

  it('xử lý bảng trống và không hiện tên thành viên mẫu', async () => {
    state.board.mockResolvedValue({ ...sample(), total: 0, me: null, entries: [] })
    show()
    expect(await screen.findByText('Chưa có thành viên được xếp hạng')).toBeInTheDocument()
    expect(screen.queryByText('Bạn 1')).not.toBeInTheDocument()
  })

  it('hiển thị khung avatar đang trang bị trên bảng xếp hạng', async () => {
    const data = sample()
    data.entries[0] = { ...data.entries[0], frame: 'GOLD' }
    data.entries[3] = { ...data.entries[3], frame: 'DIAMOND' }
    state.board.mockResolvedValue(data)
    show()
    expect(await screen.findByText('Bạn 1')).toBeInTheDocument()
    expect(document.querySelector('[data-frame="GOLD"]')).toBeInTheDocument()
    expect(document.querySelector('[data-frame="DIAMOND"]')).toBeInTheDocument()
  })

  it('trang chủ chỉ giới thiệu ba người dẫn đầu và hồ sơ có danh hiệu tuần trước', async () => {
    state.titles.mockResolvedValue([{ code: 'THREE_WEEKS', weekStart: '2026-12-07' }])
    show(<><WeeklyHighlights /><WeeklyTitles userId={1} /></>)
    expect(await screen.findByText('Phong độ ấn tượng')).toBeInTheDocument()
    expect(await screen.findByText('Bạn 3')).toBeInTheDocument()
    expect(screen.queryByText('Bạn 4')).not.toBeInTheDocument()
    expect(screen.getByText('Xem bảng xếp hạng')).toHaveAttribute('href', '/leaderboard')
  })
})
