import { prepareImage } from './images'

// Photos and videos sent in chat / support. Limits mirror the backend (photos 5 MB after
// preparation, videos 20 MB; the server re-checks both by content, not by name).

export const MAX_VIDEO_BYTES = 20 * 1024 * 1024
const VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm']

export const ATTACHMENT_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm'

export function isVideoFile(file: File): boolean {
  return VIDEO_TYPES.includes(file.type) || /\.(mp4|mov|webm)$/i.test(file.name)
}

/** Validates a picked file and converts/shrinks photos; throws a Vietnamese message when it cannot be sent. */
export async function prepareAttachment(file: File): Promise<File> {
  if (file.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi)$/i.test(file.name)) {
    if (!isVideoFile(file)) throw new Error('Chỉ gửi được video MP4, MOV hoặc WebM.')
    if (file.size > MAX_VIDEO_BYTES) throw new Error('Video tối đa 20 MB. Hãy cắt ngắn hoặc giảm chất lượng video.')
    return file
  }
  return prepareImage(file)
}
