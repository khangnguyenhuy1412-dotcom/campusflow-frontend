import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { StaffAssistantChat } from './StaffAssistantChat'

const mocks = vi.hoisted(() => ({
  staffChat: vi.fn(),
  send: vi.fn(),
  open: vi.fn(),
}))

vi.mock('../api/endpoints', () => ({
  assistantApi: { status: () => Promise.resolve({ enabled: true }), staffChat: mocks.staffChat },
  staffSupportApi: { send: mocks.send, open: mocks.open },
}))

function renderChat(context: { exchangeId?: number } | null = { exchangeId: 7 }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <StaffAssistantChat
        context={context}
        contextLabel={context ? 'giao dịch #7' : null}
        pendingQuestion={null}
        onQuestionUsed={() => {}}
        onClearContext={() => {}}
      />
    </QueryClientProvider>,
  )
}

describe('StaffAssistantChat', () => {
  beforeEach(() => {
    sessionStorage.clear()
    mocks.staffChat.mockReset()
    mocks.send.mockReset().mockResolvedValue({})
    mocks.open.mockReset().mockResolvedValue({})
  })

  it('asks about the case in view and shows bold headings without asterisks', async () => {
    mocks.staffChat.mockResolvedValue({ reply: '**Tóm tắt**\nNgười mua chưa nhận được hàng.', drafts: [] })
    renderChat()

    fireEvent.click(screen.getByText('Tóm tắt vụ này giúp mình'))

    expect(await screen.findByText('Tóm tắt')).toHaveProperty('tagName', 'STRONG')
    expect(mocks.staffChat).toHaveBeenCalledWith([{ role: 'user', content: 'Tóm tắt vụ này giúp mình' }], { exchangeId: 7 })
    expect(screen.getByText(/Đang xem/)).toHaveTextContent('giao dịch #7')
  })

  it('sends a draft only when the moderator presses send, to the right conversation', async () => {
    mocks.staffChat.mockResolvedValue({
      reply: 'Mình đã soạn 2 tin nhắn.',
      drafts: [
        { ticketId: 31, userId: 5, userName: 'Người mua', disputeId: null, subject: null, text: 'Bạn gửi thêm ảnh nhé.' },
        { ticketId: null, userId: 6, userName: 'Người bán', disputeId: 4, subject: 'Cần thêm thông tin', text: 'Bạn giải thích giúp nhé.' },
      ],
    })
    renderChat()
    fireEvent.click(screen.getByText('Soạn tin yêu cầu bổ sung bằng chứng cho hai bên'))
    const buyerDraft = await screen.findByLabelText('Nội dung tin nhắn cho Người mua')
    expect(mocks.send).not.toHaveBeenCalled()

    fireEvent.change(buyerDraft, { target: { value: 'Bạn gửi thêm ảnh trong 48 giờ nhé.' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Gửi' })[0])
    expect(await screen.findByText('Đã gửi')).toBeInTheDocument()
    expect(mocks.send).toHaveBeenCalledWith(31, 'Bạn gửi thêm ảnh trong 48 giờ nhé.')

    // No open conversation with the seller: sending opens one, linked to the complaint
    fireEvent.click(screen.getAllByRole('button', { name: 'Gửi' })[0])
    await screen.findAllByText('Đã gửi')
    expect(mocks.open).toHaveBeenCalledWith(6, 'Cần thêm thông tin', 'Bạn giải thích giúp nhé.', { disputeId: 4 })
  })
})
