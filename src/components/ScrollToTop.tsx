import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router'

/**
 * Opening a new page starts at the top, as on a normal website. Without this, clicking a card in
 * "Tin tương tự" at the bottom of an item kept the page scrolled down, so the new item looked as if
 * it had not opened. Back/forward (POP) is left to the browser so users return where they were.
 */
export function ScrollToTop() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()

  useLayoutEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, navigationType])

  return null
}
