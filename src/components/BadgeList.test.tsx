import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Badge } from '../api/types'
import { usersApi } from '../api/endpoints'
import { BadgeList, PinnedBadges } from './BadgeList'

vi.mock('../api/endpoints', () => ({ usersApi: { saveBadgePins: vi.fn() } }))

function badge(code: string, pinOrder: number | null = null): Badge {
  return { code, name: code, pinOrder, description: 'Đã xác minh', earned: true, progress: 1, target: 1, conditions: [] }
}
const locked: Badge = {
  ...badge('Giao dịch chuẩn'),
  earned: false,
  progress: 5,
  target: 5,
  conditions: [
    { label: 'Giao dịch', value: 5, target: 5 },
    { label: 'Người đánh giá', value: 2, target: 3 },
    { label: 'Điểm trung bình', value: 4.499, target: 4.5 },
  ],
}

function show(badges: Badge[], isMe = true) {
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <BadgeList userId={7} badges={badges} isMe={isMe} />
    </QueryClientProvider>,
  )
  return client
}

describe('Bộ sưu tập huy hiệu', () => {
  it('cho chủ hồ sơ xem các điều kiện còn thiếu dù đủ số giao dịch', () => {
    show([locked])
    expect(screen.getByText('Chưa đạt')).toBeInTheDocument()
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    expect(screen.getByText('4,49 / 4,5')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('ẩn tiến độ và thao tác chỉnh sửa trên hồ sơ công khai', () => {
    show([locked, badge('Mầm xanh')], false)
    expect(screen.getByText('Mầm xanh')).toBeInTheDocument()
    expect(screen.queryByText(locked.name)).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('hiện đúng thứ tự ghim và bỏ qua huy hiệu không còn đủ điều kiện', () => {
    render(<PinnedBadges badges={[badge('Hai', 2), badge('Một', 1), { ...locked, pinOrder: 3 }]} open={vi.fn()} />)
    expect(screen.getAllByRole('button').map((item) => item.textContent)).toEqual(['Một', 'Hai'])
  })

  it('chặn ghim quá ba và giữ thứ tự còn lại khi bỏ ghim', async () => {
    const saved = [badge('A', 1), badge('C', 2)]
    vi.mocked(usersApi.saveBadgePins).mockResolvedValueOnce(saved)
    const client = show([badge('C', 3), badge('A', 1), badge('B', 2), badge('D')])
    expect(screen.getByLabelText('Ghim D')).toBeDisabled()
    fireEvent.click(screen.getByLabelText('Bỏ ghim B'))
    await waitFor(() => expect(client.getQueryData(['badges', 7, 'owner'])).toEqual(saved))
    expect(vi.mocked(usersApi.saveBadgePins).mock.calls[0][0]).toEqual(['A', 'C'])
  })
})
