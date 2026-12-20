import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AiInsightCard } from './AiInsightCard'

function renderCard(load: () => Promise<{ text: string | null; facts: Record<string, unknown>; aiAvailable: boolean; generatedAt: string | null }>) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <AiInsightCard title="AI đánh giá an toàn" load={load} renderFacts={(facts) => <span>Giá: {String(facts.price)}</span>} />
    </QueryClientProvider>,
  )
}

describe('AiInsightCard', () => {
  it('loads only on demand and shows the note with its facts and a warning', async () => {
    const load = vi.fn().mockResolvedValue({ text: '**Mức độ rủi ro**: Thấp', facts: { price: 100 }, aiAvailable: true, generatedAt: null })
    renderCard(load)
    expect(load).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: /Xem nhận xét AI/ }))

    expect(await screen.findByText(/Thấp/)).toBeInTheDocument()
    expect(screen.getByText('Giá: 100')).toBeInTheDocument()
    expect(screen.getByText(/AI có thể sai/)).toBeInTheDocument()
  })

  it('still shows the facts when AI is off on the server', async () => {
    renderCard(() => Promise.resolve({ text: null, facts: { price: 50 }, aiAvailable: false, generatedAt: null }))

    fireEvent.click(screen.getByRole('button', { name: /Xem nhận xét AI/ }))

    expect(await screen.findByText(/AI đang tắt/)).toBeInTheDocument()
    expect(screen.getByText('Giá: 50')).toBeInTheDocument()
  })
})
