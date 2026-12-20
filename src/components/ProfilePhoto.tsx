import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Camera, Loader2, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { usersApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { errorMessage } from '../lib/errors'
import { IMAGE_ACCEPT, prepareImage } from '../lib/images'
import { FramedAvatar } from './RewardDecor'
import { Button, Modal } from './ui'

/** Shared by account settings and the student's own public profile. */
export function ProfileAvatar({ name, url, size, editable, frame }: { name: string; url: string | null; size: number; editable: boolean; frame?: string | null }) {
  return (
    <div className="profile-portrait relative shrink-0">
      <FramedAvatar name={name} url={url} size={size} frame={frame} className="ring-4 ring-surface" />
      {editable && <ProfilePhoto kind="avatar" />}
    </div>
  )
}

export function ProfilePhoto({ kind, resettable = false }: { kind: 'cover' | 'avatar'; resettable?: boolean }) {
  const { user, reloadUser } = useAuth()
  const client = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null)
  const [reset, setReset] = useState(false)
  const cover = kind === 'cover'
  const label = cover ? 'Đổi ảnh bìa' : 'Đổi ảnh đại diện'
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url) }, [preview])

  const prepare = useMutation({
    mutationFn: prepareImage,
    onSuccess: (file) => setPreview({ file, url: URL.createObjectURL(file) }),
    onError: (error) => toast.error(error.message),
  })
  const save = useMutation({
    mutationFn: async () => {
      if (reset) return usersApi.resetCover()
      if (!preview) return
      if (cover) return usersApi.uploadCover(preview.file)
      await usersApi.uploadAvatar(preview.file)
      await reloadUser()
    },
    onSuccess: async () => {
      setPreview(null)
      setReset(false)
      await client.invalidateQueries({ queryKey: ['profile', user?.id] })
      toast.success(reset ? 'Đã khôi phục ảnh bìa mặc định' : cover ? 'Đã cập nhật ảnh bìa' : 'Đã cập nhật ảnh đại diện')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const close = () => {
    if (save.isPending) return
    setReset(false)
    setPreview(null)
  }
  const busy = prepare.isPending || save.isPending

  return (
    <>
      <div className={cover ? 'cover-buttons' : 'avatar-buttons'}>
        <button type="button" aria-label={label} title={label} disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2 className="animate-spin" size={17} /> : <Camera size={17} />}
          {cover && <span>{label}</span>}
        </button>
        {cover && resettable && (
          <button type="button" title="Khôi phục ảnh bìa mặc định" aria-label="Khôi phục ảnh bìa mặc định" disabled={busy} onClick={() => setReset(true)}>
            <RotateCcw size={17} />
          </button>
        )}
        <input hidden type="file" accept={IMAGE_ACCEPT} ref={input} onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) prepare.mutate(file)
        }} />
      </div>
      <Modal open={!!preview || reset} onClose={close} title={reset ? 'Khôi phục ảnh bìa mặc định?' : label}>
        {preview && <img src={preview.url} alt="Xem trước" className={cover ? 'aspect-[4/1] w-full rounded-md object-cover' : 'mx-auto size-44 rounded-full object-cover'} />}
        <p className="mt-3 text-sm text-slate-600">{reset ? 'Ảnh bìa hiện tại sẽ được gỡ khỏi hồ sơ.' : cover ? 'Ảnh bìa hiển thị công khai và được căn giữa theo chiều rộng màn hình.' : 'Ảnh đại diện sẽ được cập nhật trên hồ sơ và trong cài đặt.'}</p>
        <div className="mt-5 flex justify-end gap-2">
          {preview && <Button variant="ghost" disabled={busy} onClick={() => input.current?.click()}>Chọn lại</Button>}
          <Button variant="secondary" disabled={busy} onClick={close}>Hủy</Button>
          <Button loading={busy} onClick={() => save.mutate()}>{reset ? 'Khôi phục' : 'Lưu ảnh'}</Button>
        </div>
      </Modal>
    </>
  )
}
