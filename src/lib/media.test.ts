import { describe, expect, it, vi } from 'vitest'
import { isVideoFile, MAX_VIDEO_BYTES, prepareAttachment } from './media'

vi.mock('./images', () => ({
  // Photo preparation (HEIC conversion, canvas resizing) needs a real browser; it has its own checks
  prepareImage: vi.fn(async (file: File) => file),
}))

function fileOf(name: string, type: string, size = 10): File {
  const file = new File(['x'], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

describe('isVideoFile', () => {
  it('accepts the formats browsers play: MP4, MOV and WebM', () => {
    expect(isVideoFile(fileOf('a.mp4', 'video/mp4'))).toBe(true)
    expect(isVideoFile(fileOf('IMG_0001.MOV', ''))).toBe(true)
    expect(isVideoFile(fileOf('clip.webm', 'video/webm'))).toBe(true)
  })

  it('rejects photos and other videos', () => {
    expect(isVideoFile(fileOf('a.jpg', 'image/jpeg'))).toBe(false)
    expect(isVideoFile(fileOf('a.mkv', 'video/x-matroska'))).toBe(false)
  })
})

describe('prepareAttachment', () => {
  it('passes supported videos through unchanged', async () => {
    const video = fileOf('giao-nhan.mp4', 'video/mp4', 5 * 1024 * 1024)
    await expect(prepareAttachment(video)).resolves.toBe(video)
  })

  it('explains the 20 MB video limit', async () => {
    await expect(prepareAttachment(fileOf('dai.mp4', 'video/mp4', MAX_VIDEO_BYTES + 1))).rejects.toThrow('Video tối đa 20 MB')
  })

  it('rejects video formats the server would refuse', async () => {
    await expect(prepareAttachment(fileOf('a.avi', 'video/x-msvideo'))).rejects.toThrow('MP4, MOV hoặc WebM')
  })

  it('sends photos through the image preparation', async () => {
    const { prepareImage } = await import('./images')
    const photo = fileOf('a.png', 'image/png')
    await prepareAttachment(photo)
    expect(prepareImage).toHaveBeenCalledWith(photo)
  })
})
