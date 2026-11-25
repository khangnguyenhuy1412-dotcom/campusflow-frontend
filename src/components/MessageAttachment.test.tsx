import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AttachmentView, PendingAttachment } from './MessageAttachment'

describe('AttachmentView', () => {
  it('plays videos inline with controls', () => {
    const { container } = render(<AttachmentView url="/uploads/chat/2026/11/a.mp4" type="VIDEO" />)
    const video = container.querySelector('video')
    expect(video).not.toBeNull()
    expect(video).toHaveAttribute('controls')
    expect(video?.getAttribute('src')).toContain('/uploads/chat/2026/11/a.mp4')
  })

  it('shows photos as a link to the full-size file', () => {
    render(<AttachmentView url="/uploads/chat/2026/11/a.jpg" type="IMAGE" />)
    const image = screen.getByRole('img', { name: 'Ảnh đính kèm' })
    expect(image.closest('a')).toHaveAttribute('target', '_blank')
  })

  it('reports when the media has loaded, so chats can stay scrolled to the bottom', () => {
    const onLoad = vi.fn()
    render(<AttachmentView url="/uploads/chat/a.jpg" type="IMAGE" onLoad={onLoad} />)
    fireEvent.load(screen.getByRole('img'))
    expect(onLoad).toHaveBeenCalledOnce()
  })
})

describe('PendingAttachment', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => vi.restoreAllMocks())

  it('previews the picked file with its kind and size, and frees the preview when removed', () => {
    const file = new File([new Uint8Array(1024 * 1024)], 'giao-nhan.mp4', { type: 'video/mp4' })
    const onRemove = vi.fn()
    const { unmount } = render(<PendingAttachment file={file} onRemove={onRemove} />)

    expect(screen.getByText('giao-nhan.mp4')).toBeInTheDocument()
    expect(screen.getByText(/Video · 1.0 MB/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ tệp đính kèm' }))
    expect(onRemove).toHaveBeenCalledOnce()

    unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview')
  })
})
