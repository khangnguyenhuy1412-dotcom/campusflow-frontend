import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { MembersOnly } from './MembersOnly'

const auth = vi.hoisted(() => ({ roles: [] as string[] }))
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ status: 'authenticated', user: { id: 1, roles: auth.roles } }) }))

function renderAt(roles: string[]) {
  auth.roles = roles
  render(
    <MemoryRouter initialEntries={['/exchanges']}>
      <Routes>
        <Route element={<MembersOnly />}>
          <Route path="exchanges" element={<p>Trang giao dịch</p>} />
        </Route>
        <Route path="admin" element={<p>Trang quản trị</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('MembersOnly', () => {
  it('lets students into marketplace pages', () => {
    renderAt(['ROLE_STUDENT'])
    expect(screen.getByText('Trang giao dịch')).toBeInTheDocument()
  })

  it('also lets moderators in, since they are students who trade', () => {
    renderAt(['ROLE_STUDENT', 'ROLE_MODERATOR'])
    expect(screen.getByText('Trang giao dịch')).toBeInTheDocument()
  })

  it('sends admin accounts to the admin area', () => {
    renderAt(['ROLE_STUDENT', 'ROLE_ADMIN'])
    expect(screen.getByText('Trang quản trị')).toBeInTheDocument()
    expect(screen.queryByText('Trang giao dịch')).not.toBeInTheDocument()
  })
})
