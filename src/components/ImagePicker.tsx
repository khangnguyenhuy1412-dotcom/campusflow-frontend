import { ImagePlus, Loader2, Star, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { toast } from 'sonner'
import { assetUrl } from '../api/client'
import { cn } from '../lib/cn'
import { IMAGE_ACCEPT, MAX_IMAGES, prepareImage } from '../lib/images'

/** A photo chosen in this session, not uploaded yet. */
export interface PendingImage {
  key: string
  file: File
  preview: string
}

/** An already uploaded photo (listing or wanted post). */
export interface PickerImage {
  id: number
  url: string
  thumbnailUrl: string | null
  primary?: boolean
  sortOrder?: number
}

interface ImagePickerProps<T extends PickerImage> {
  existing: T[]
  pending: PendingImage[]
  onAdd: (images: PendingImage[]) => void
  onRemovePending: (key: string) => void
  onRemoveExisting?: (image: T) => void
  onMakePrimary?: (image: T) => void
  busyImageId?: number | null
  max?: number
  hint?: string
}

export function ImagePicker<T extends PickerImage>({
  existing,
  pending,
  onAdd,
  onRemovePending,
  onRemoveExisting,
  onMakePrimary,
  busyImageId,
  max = MAX_IMAGES,
  hint = 'JPEG, PNG, WebP hoặc ảnh HEIC từ iPhone (tự chuyển đổi). Ảnh đầu tiên là ảnh bìa.',
}: ImagePickerProps<T>) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [processing, setProcessing] = useState(0)
  const total = existing.length + pending.length + processing
  const remaining = max - total

  // Free the preview URLs of photos removed from the list (and all of them on unmount)
  const pendingRef = useRef(pending)
  useEffect(() => {
    pendingRef.current = pending
  }, [pending])
  useEffect(() => () => pendingRef.current.forEach((image) => URL.revokeObjectURL(image.preview)), [])

  async function addFiles(files: FileList | File[]) {
    const list = Array.from(files)
    if (list.length > remaining) toast.warning(`Tối đa ${max} ảnh cho mỗi tin, đã bỏ bớt ${list.length - remaining} ảnh.`)
    const accepted = list.slice(0, Math.max(remaining, 0))
    setProcessing((value) => value + accepted.length)
    const prepared: PendingImage[] = []
    for (const file of accepted) {
      try {
        const ready = await prepareImage(file)
        prepared.push({ key: crypto.randomUUID(), file: ready, preview: URL.createObjectURL(ready) })
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Không đọc được ảnh.')
      } finally {
        setProcessing((value) => value - 1)
      }
    }
    if (prepared.length) onAdd(prepared)
  }

  function onDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    if (event.dataTransfer.files.length) void addFiles(event.dataTransfer.files)
  }

  const sortedExisting = [...existing].sort((a, b) => Number(b.primary ?? false) - Number(a.primary ?? false) || (a.sortOrder ?? 0) - (b.sortOrder ?? 0))

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {sortedExisting.map((image) => (
          <figure key={image.id} className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <img src={assetUrl(image.thumbnailUrl ?? image.url) ?? undefined} alt="" className="h-full w-full object-cover" />
            {image.primary && (
              <span className="absolute left-1.5 top-1.5 rounded-md bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">Ảnh bìa</span>
            )}
            {busyImageId === image.id && (
              <span className="absolute inset-0 flex items-center justify-center bg-surface/60">
                <Loader2 className="animate-spin text-brand-600" />
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-black/60 to-transparent p-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
              {!image.primary && onMakePrimary && (
                <button type="button" onClick={() => onMakePrimary(image)} className="rounded-lg bg-surface/90 p-1.5 text-slate-700 hover:text-brand-600" title="Đặt làm ảnh bìa">
                  <Star size={14} />
                </button>
              )}
              {onRemoveExisting && (
                <button type="button" onClick={() => onRemoveExisting(image)} className="rounded-lg bg-surface/90 p-1.5 text-slate-700 hover:text-rose-600" title="Xóa ảnh">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </figure>
        ))}
        {pending.map((image, index) => (
          <figure key={image.key} className="group relative aspect-square overflow-hidden rounded-xl border border-brand-200 bg-slate-100">
            <img src={image.preview} alt="" className="h-full w-full object-cover" />
            {existing.length === 0 && index === 0 && (
              <span className="absolute left-1.5 top-1.5 rounded-md bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">Ảnh bìa</span>
            )}
            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-surface/90 px-1.5 py-0.5 text-[10px] font-medium text-brand-700">Mới</span>
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(image.preview)
                onRemovePending(image.key)
              }}
              className="absolute right-1.5 top-1.5 rounded-lg bg-surface/90 p-1.5 text-slate-700 hover:text-rose-600"
              title="Bỏ ảnh"
            >
              <Trash2 size={14} />
            </button>
          </figure>
        ))}
        {Array.from({ length: processing }, (_, index) => (
          <div key={`processing-${index}`} className="flex aspect-square items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
            <Loader2 className="animate-spin text-brand-500" />
          </div>
        ))}
        {remaining > 0 && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              'flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed text-center transition',
              dragging ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-300 bg-slate-50/50 text-slate-500 hover:border-brand-400 hover:bg-brand-50/50 hover:text-brand-600',
            )}
          >
            <ImagePlus size={24} />
            <span className="px-1 text-xs font-medium">Thêm ảnh</span>
            <span className="text-[10px] text-slate-400">
              {total}/{max}
            </span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        hidden
        onChange={(event) => {
          if (event.target.files) void addFiles(event.target.files)
          event.target.value = ''
        }}
      />
      <p className="mt-2 text-xs text-slate-500">{hint}</p>
    </div>
  )
}
