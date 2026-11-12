// Prepares photos in the browser before upload: iPhone HEIC -> JPEG, and big photos are scaled down,
// so uploads stay under the backend's 5 MB limit and are fast on mobile data.

export const MAX_IMAGES = 5
const MAX_DIMENSION = 1920
const RESIZE_ABOVE_BYTES = 1.5 * 1024 * 1024
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif'

function isHeic(file: File): boolean {
  return /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
}

function renamed(name: string, extension: string): string {
  return `${name.replace(/\.[^.]+$/, '')}.${extension}`
}

async function heicToJpeg(file: File): Promise<File> {
  // Loaded on demand: the converter is large and most uploads do not need it
  const { default: heic2any } = await import('heic2any')
  const result = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.85 })
  const blob = Array.isArray(result) ? result[0] : result
  return new File([blob], renamed(file.name, 'jpg'), { type: 'image/jpeg' })
}

async function downscale(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height))
  if (scale === 1 && file.size <= RESIZE_ABOVE_BYTES) {
    bitmap.close()
    return file
  }
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  // PNGs may be transparent (stickers, scans): keep them PNG, everything else becomes JPEG
  const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85))
  if (!blob || blob.size >= file.size) return file
  return new File([blob], type === 'image/png' ? file.name : renamed(file.name, 'jpg'), { type })
}

/** Converts and shrinks one photo; throws a Vietnamese message when the file cannot be used. */
export async function prepareImage(file: File): Promise<File> {
  let prepared = file
  if (isHeic(file)) {
    try {
      prepared = await heicToJpeg(file)
    } catch {
      throw new Error(`Không chuyển được ảnh HEIC "${file.name}". Hãy chọn ảnh JPEG/PNG.`)
    }
  } else if (!ACCEPTED.includes(file.type)) {
    throw new Error(`"${file.name}" không phải ảnh JPEG, PNG, WebP hoặc HEIC.`)
  }
  try {
    return await downscale(prepared)
  } catch {
    return prepared
  }
}
