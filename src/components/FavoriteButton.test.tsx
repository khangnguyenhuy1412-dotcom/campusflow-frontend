import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FavoriteButton } from './FavoriteButton'

const auth = vi.hoisted(() => ({ status: 'authenticated', user: { id: 1 } as { id: number } | null }))
const favorites = vi.hoisted(() => ({ saved: new Set<number>(), toggle: vi.fn() }))

vi.mock('../auth/useAuth', () => ({ useAuth: () => auth }))
vi.mock('../hooks/useFavorites', () => ({
  useFavorites: () => ({ isSaved: (id: number) => favorites.saved.has(id), toggle: favorites.toggle, enabled: true }),
}))

function renderAt(ui: ReactNode) {
  return render(
    <MemoryRouter initialEntries={['/items/7']}>
      <Routes>
        <Route path="/items/7" element={ui} />
        <Route path="/login" element={<p>Trang đăng nhập</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('FavoriteButton', () => {
  beforeEach(() => {
    auth.status = 'authenticated'
    auth.user = { id: 1 }
    favorites.saved = new Set()
    favorites.toggle.mockClear()
  })

  it('is not shown on your own listing', () => {
    const { container } = renderAt(<FavoriteButton itemId={7} ownerId={1} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('saves another student’s listing', () => {
    renderAt(<FavoriteButton itemId={7} ownerId={2} />)
    const button = screen.getByRole('button', { name: 'Lưu tin' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(button)
    expect(favorites.toggle).toHaveBeenCalledWith(7)
  })

  it('shows the saved state', () => {
    favorites.saved = new Set([7])
    renderAt(<FavoriteButton itemId={7} ownerId={2} variant="button" />)
    expect(screen.getByRole('button', { name: /Đã lưu/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('sends guests to the login page instead of saving', () => {
    auth.status = 'anonymous'
    auth.user = null
    renderAt(<FavoriteButton itemId={7} ownerId={2} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tin' }))
    expect(favorites.toggle).not.toHaveBeenCalled()
    expect(screen.getByText('Trang đăng nhập')).toBeInTheDocument()
  })
})
