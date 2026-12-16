import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter, Outlet, Route, Routes, useSearchParams } from 'react-router'
import { describe, expect, it } from 'vitest'
import { CategoryMenu } from './CategoryMenu'

function Header() {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  return (
    <>
      <header ref={setSlot} />
      <Outlet context={slot} />
    </>
  )
}

function Filter() {
  const [params, setParams] = useSearchParams()
  return (
    <>
      <CategoryMenu>
        <button onClick={() => setParams({ categoryId: '1' })}>Sách</button>
      </CategoryMenu>
      <output>{params.toString()}</output>
    </>
  )
}

function openMenu() {
  render(
    <MemoryRouter>
      <Routes>
        <Route element={<Header />}>
          <Route index element={<Filter />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
  const toggle = screen.getByRole('button', { name: 'Danh mục' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(toggle)
  return { toggle, option: screen.getByRole('button', { name: 'Sách' }) }
}

describe('CategoryMenu', () => {
  it('renders the filter in the header and returns focus after selection', () => {
    const { toggle, option } = openMenu()
    expect(screen.getByRole('banner')).toContainElement(option)
    fireEvent.click(option)
    expect(screen.getByRole('status')).toHaveTextContent('categoryId=1')
    expect(toggle).toHaveFocus()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('dismisses on Escape without selecting a category', () => {
    const { toggle, option } = openMenu()
    option.focus()
    fireEvent.keyDown(option, { key: 'Escape' })
    expect(toggle).toHaveFocus()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('closes on an outside pointer press', () => {
    const { toggle } = openMenu()
    fireEvent.pointerDown(document.body)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })
})
