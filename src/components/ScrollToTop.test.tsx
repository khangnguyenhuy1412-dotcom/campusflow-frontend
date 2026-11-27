import { act, render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ScrollToTop } from './ScrollToTop'

function setup() {
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const router = createMemoryRouter(
    [{ path: '*', element: <ScrollToTop /> }],
    { initialEntries: ['/items/1'] },
  )
  render(<RouterProvider router={router} />)
  scrollTo.mockClear()
  return { router, scrollTo }
}

describe('ScrollToTop', () => {
  afterEach(() => vi.restoreAllMocks())

  it('scrolls to the top when opening another page, e.g. a similar item', async () => {
    const { router, scrollTo } = setup()
    await act(() => router.navigate('/items/2'))
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('leaves back/forward navigation to the browser', async () => {
    const { router, scrollTo } = setup()
    await act(() => router.navigate('/items/2'))
    scrollTo.mockClear()
    await act(() => router.navigate(-1))
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
