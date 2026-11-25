import { Film, Paperclip, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { assetUrl } from '../api/client'
import type { AttachmentType } from '../api/types'
import { cn } from '../lib/cn'
import { ATTACHMENT_ACCEPT, isVideoFile, prepareAttachment } from '../lib/media'

/**
 * A photo or video inside a message bubble. Photos open full size in a new tab. {@code onLoad} fires once
 * the media has its real height, so a chat can keep itself scrolled to the newest message.
 */
export function AttachmentView({ url, type, onLoad }: { url: string; type: AttachmentType; onLoad?: () => void }) {
  const src = assetUrl(url) ?? undefined
  if (type === 'VIDEO') {
    return <video src={src} controls preload="metadata" playsInline onLoadedMetadata={onLoad} className="max-h-80 w-full max-w-xs rounded-xl bg-black" />
  }
  return (
    <a href={src} target="_blank" rel="noreferrer" className="block">
      <img src={src} alt="Ảnh đính kèm" loading="lazy" onLoad={onLoad} className="max-h-72 w-auto max-w-full rounded-xl object-cover sm:max-w-xs" />
    </a>
  )
}

/** Paperclip button that lets the user pick one photo or video. */
export function AttachButton({ onPick, disabled }: { onPick: (file: File) => void; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const [preparing, setPreparing] = useState(false)

  async function handle(file: File | undefined) {
    if (!file) return
    setPreparing(true)
    try {
      onPick(await prepareAttachment(file))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không dùng được tệp này')
    } finally {
      setPreparing(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <>
      <input ref={input} type="file" accept={ATTACHMENT_ACCEPT} className="hidden" onChange={(event) => void handle(event.target.files?.[0])} />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={disabled || preparing}
        className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-slate-500 transition hover:bg-slate-100 hover:text-brand-600 disabled:opacity-40', preparing && 'animate-pulse')}
        aria-label="Đính kèm ảnh hoặc video"
        title="Gửi ảnh hoặc video (tối đa 20 MB)"
      >
        <Paperclip size={19} />
      </button>
    </>
  )
}

/** Preview of the file waiting to be sent, with a button to remove it. */
export function PendingAttachment({ file, onRemove }: { file: File; onRemove: () => void }) {
  // The object URL is an external resource: created and revoked by the same effect, so it stays
  // valid when React runs effects twice in development (StrictMode)
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file)
    // oxlint-disable-next-line react/set-state-in-effect
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])
  const video = isVideoFile(file)

  return (
    <div className="flex items-center gap-3 border-t border-slate-100 bg-slate-50 px-4 py-2">
      <div className="relative h-14 w-14 overflow-hidden rounded-xl bg-slate-200">
        {video ? <video src={url} muted className="h-full w-full object-cover" /> : <img src={url} alt="" className="h-full w-full object-cover" />}
        {video && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white">
            <Film size={18} />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1 text-xs text-slate-500">
        <p className="truncate font-medium text-slate-700">{file.name}</p>
        <p>
          {video ? 'Video' : 'Ảnh'} · {(file.size / 1024 / 1024).toFixed(1)} MB · có thể thêm chú thích rồi bấm gửi
        </p>
      </div>
      <button type="button" onClick={onRemove} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700" aria-label="Bỏ tệp đính kèm">
        <X size={16} />
      </button>
    </div>
  )
}
