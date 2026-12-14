import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HelpBubble } from './HelpBubble'

const mocks = vi.hoisted(() => ({
  enabled: true,
  chat: vi.fn(),
}))

vi.mock('../api/endpoints', () => ({
  assistantApi: {
    status: () => Promise.resolve({ enabled: mocks.enabled }),
    chat: mocks.chat,
  },
  supportApi: { list: () => Promise.resolve({ content: [], page: 0, totalPages: 0, totalElements: 0 }) },
  staffSupportApi: {},
}))

function renderBubble(path = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <HelpBubble />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Hỗ trợ' }))
}

describe('HelpBubble', () => {
  beforeEach(() => {
    sessionStorage.clear()
    mocks.chat.mockReset()
  })

  it('answers with linked listings and cards from the assistant', async () => {
    mocks.enabled = true
    mocks.chat.mockResolvedValue({
      reply: 'Có #57 Máy tính Casio fx-580VN – 450.000 đ',
      items: [{ id: 57, title: 'Máy tính Casio fx-580VN', itemType: 'SALE', price: 450000, thumbnailUrl: null }],
      suggestStaff: false,
    })
    renderBubble()

    fireEvent.click(await screen.findByText('Tìm giáo trình Giải tích 1 giá rẻ'))

    expect(await screen.findByRole('link', { name: '#57' })).toHaveAttribute('href', '/items/57')
    expect(screen.getByText('Máy tính Casio fx-580VN')).toBeInTheDocument()
    expect(mocks.chat).toHaveBeenCalledWith([{ role: 'user', content: 'Tìm giáo trình Giải tích 1 giá rẻ' }], {})
  })

  it('sends the listing being viewed as context', async () => {
    mocks.enabled = true
    mocks.chat.mockResolvedValue({ reply: 'Người bán có 4.8 sao', items: [], suggestStaff: false })
    renderBubble('/items/12')

    fireEvent.click(await screen.findByText('Người bán món này có uy tín không?'))

    await screen.findByText('Người bán có 4.8 sao')
    expect(mocks.chat).toHaveBeenCalledWith(expect.any(Array), { itemId: 12 })
  })

  it('offers the moderation team when the assistant cannot help', async () => {
    mocks.enabled = true
    mocks.chat.mockResolvedValue({ reply: 'Chuyện này cần ban quản trị xử lý.', items: [], suggestStaff: true })
    renderBubble()

    fireEvent.click(await screen.findByText('Làm sao để khiếu nại?'))
    fireEvent.click(await screen.findByRole('button', { name: /Gặp ban quản trị/ }))

    expect(await screen.findByDisplayValue('Làm sao để khiếu nại?')).toBeInTheDocument()
  })

  it('only offers the moderation team when the server has no AI key', async () => {
    mocks.enabled = false
    renderBubble()

    expect(await screen.findByText(/Nhắn ban quản trị CampusFlow/)).toBeInTheDocument()
    expect(screen.queryByText('Trợ lý AI')).not.toBeInTheDocument()
  })
})
