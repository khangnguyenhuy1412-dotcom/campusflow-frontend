import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PublicProfile } from '../api/types'
import { ProfileHeader } from './ProfileHeader'

const state = vi.hoisted(() => ({
  auth: { status: 'authenticated', user: { id: 1, verified: true, roles: ['ROLE_STUDENT'] } },
  blocked: false,
  direct: vi.fn(),
  updateBio: vi.fn(),
}))
vi.mock('../auth/useAuth', () => ({ useAuth: () => state.auth }))
vi.mock('../api/endpoints', () => ({ chatApi: { direct: state.direct }, usersApi: { updateBio: state.updateBio } }))
vi.mock('../hooks/useBlockedUsers', () => ({ useBlockedUsers: () => ({ data: { content: state.blocked ? [{ id: 2 }] : [] } }) }))
vi.mock('../hooks/useFollowing', () => ({ useFollowing: () => ({ isFollowing: () => false }) }))

const profile: PublicProfile = {
  id: 2, fullName: 'Minh Anh', university: 'Đại học', joinedAt: '2026-01-01', verified: true,
  bio: null, avatarUrl: null, coverUrl: null, followerCount: 3, reviewCount: 0, reputationScore: null,
  verifiedDeals: 4, giftsGiven: 1, acceptsDirectChat: true,
}

function show(isMe = false, acceptsDirectChat = true) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/users/2']}>
        <Routes>
          <Route path="/users/2" element={<ProfileHeader profile={{ ...profile, acceptsDirectChat }} isMe={isMe} />} />
          <Route path="/chat/42" element={<div>Direct chat</div>} />
          <Route path="/login" element={<div>Login</div>} />
          <Route path="/verify-email" element={<div>Verify</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ProfileHeader', () => {
  beforeEach(() => {
    state.auth = { status: 'authenticated', user: { id: 1, verified: true, roles: ['ROLE_STUDENT'] } }
    state.blocked = false
    vi.clearAllMocks()
  })

  it('opens a direct thread without needing a listing', async () => {
    state.direct.mockResolvedValue({ id: 42 })
    show()
    expect(screen.queryByLabelText('Đổi ảnh đại diện')).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('Nhắn tin'))
    expect(await screen.findByText('Direct chat')).toBeInTheDocument()
    expect(state.direct).toHaveBeenCalledWith(2)
  })

  it('requires verification before starting a thread', () => {
    state.auth.user.verified = false
    show()
    fireEvent.click(screen.getByText('Nhắn tin'))
    expect(screen.getByText('Verify')).toBeInTheDocument()
    expect(state.direct).not.toHaveBeenCalled()
  })

  it('hides messaging when blocked or the recipient cannot receive direct chats', () => {
    state.blocked = true
    const { unmount } = show()
    expect(screen.queryByText('Nhắn tin')).not.toBeInTheDocument()
    unmount()
    state.blocked = false
    show(false, false)
    expect(screen.queryByText('Nhắn tin')).not.toBeInTheDocument()
  })

  it('shows owner controls and updates only the public bio', async () => {
    state.auth.user.id = 2
    state.updateBio.mockResolvedValue(undefined)
    show(true)
    expect(screen.queryByText('Nhắn tin')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Đổi ảnh đại diện')).toBeInTheDocument()
    expect(screen.getByLabelText('Đổi ảnh bìa')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Thêm giới thiệu'))
    fireEvent.change(screen.getByLabelText('Giới thiệu'), { target: { value: '  Mê sách  ' } })
    fireEvent.click(screen.getByText('Lưu giới thiệu'))
    await waitFor(() => expect(state.updateBio).toHaveBeenCalledWith('Mê sách'))
  })
})
