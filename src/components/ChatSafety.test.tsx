import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MessageWarning } from './ChatSafety'

describe('MessageWarning', () => {
  it('renders nothing for a normal message', () => {
    const { container } = render(<MessageWarning warnings={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('explains each scam pattern in Vietnamese', () => {
    render(<MessageWarning warnings={['SUSPICIOUS_WORDS', 'EXTERNAL_LINK']} />)
    expect(screen.getByText(/chuyển khoản hoặc đặt cọc trước/)).toBeInTheDocument()
    expect(screen.getByText(/đường link ra ngoài CampusFlow/)).toBeInTheDocument()
  })

  it('still warns for a pattern added later on the server', () => {
    render(<MessageWarning warnings={['SOMETHING_NEW']} />)
    expect(screen.getByText('Hãy cẩn thận với tin nhắn này.')).toBeInTheDocument()
  })
})
