import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { CampusStory, CampusTopics } from './CampusHighlights'
import { getCampusTopics } from './campusTopics'

describe('Campus highlights', () => {
  it('skips missing categories instead of guessing a destination', () => {
    expect(getCampusTopics()).toEqual([])
    expect(getCampusTopics([{ id: 1, slug: 'khac', name: 'Khác', iconUrl: null, description: null }])).toEqual([])
  })

  it('uses the current catalog name and id even if the category has been renamed', () => {
    const topics = getCampusTopics([
      { id: 87, slug: 'giao-trinh-sach', name: 'Tủ sách khoa', iconUrl: null, description: null },
    ])
    render(<MemoryRouter><CampusTopics topics={topics} /></MemoryRouter>)
    expect(screen.getByRole('link', { name: /Tủ sách khoa/ })).toHaveAttribute('href', '/?categoryId=87')
    expect(screen.queryByText('Về phòng trọ')).toBeNull()
    expect(screen.getByRole('link', { name: 'Đăng tin tìm đồ' })).toHaveAttribute('href', '/wanted')
  })

  it('links to the existing protected listing form', () => {
    render(<MemoryRouter><CampusStory /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Đăng món đồ của bạn' })).toHaveAttribute('href', '/items/new')
  })
})
