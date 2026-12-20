import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ImagePlus, LifeBuoy, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { exchangesApi, supportApi } from '../api/endpoints'
import type { DealProblemReason, ExchangeRequest } from '../api/types'
import { errorMessage } from '../lib/errors'
import { DEAL_PROBLEM_LABELS } from '../lib/problems'
import { Button, ErrorBox, Modal, Select, TextArea } from './ui'


// Problems with the item itself are handled by "Trả hàng" on receipt; these are about the other side or the money
const MEETUP_REASONS: DealProblemReason[] = ['NO_SHOW', 'WRONG_AMOUNT', 'BAD_FAITH', 'OTHER']
const SHIPPING_REASONS: DealProblemReason[] = ['NOT_RECEIVED', 'WRONG_AMOUNT', 'BAD_FAITH', 'OTHER']
const MAX_PHOTOS = 3

/**
 * "Báo vấn đề": either side writes to the moderation team about this deal, with up to 3 photos.
 * The team sees the deal and its payments next to the conversation; the conversation continues
 * in Hỗ trợ.
 */
export function DealProblemButton({ request }: { request: ExchangeRequest }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const reasons = request.deliveryMethod === 'SHIPPING' ? SHIPPING_REASONS : MEETUP_REASONS
  const [reason, setReason] = useState<DealProblemReason>(reasons[0])
  const [message, setMessage] = useState('')
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([])
  const reports = useQuery({ queryKey: ['deal-problems', request.id], queryFn: () => exchangesApi.myProblems(request.id) })
  const openReport = reports.data?.find((ticket) => ticket.status === 'OPEN')

  const clearPhotos = () => {
    photos.forEach((photo) => URL.revokeObjectURL(photo.url))
    setPhotos([])
  }

  const send = useMutation({
    mutationFn: async () => {
      const ticket = await exchangesApi.reportProblem(request.id, reason, message.trim())
      for (const photo of photos) await supportApi.sendAttachment(ticket.id, photo.file, '')
      return ticket
    },
    onSuccess: () => {
      toast.success('Đã gửi cho ban quản trị. Bạn sẽ nhận được thông báo khi có phản hồi.')
      setOpen(false)
      setMessage('')
      clearPhotos()
      void queryClient.invalidateQueries({ queryKey: ['deal-problems', request.id] })
      void queryClient.invalidateQueries({ queryKey: ['exchanges', 'detail', request.id] })
    },
  })

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
        <span className="flex items-center gap-2 text-slate-600">
          <LifeBuoy size={16} className="text-brand-600" />
          {openReport ? 'Ban quản trị đang xem vấn đề bạn báo.' : 'Có vấn đề với giao dịch hoặc tiền? Báo trực tiếp cho ban quản trị.'}
        </span>
        <span className="flex gap-3">
          {openReport && (
            <Link to={`/support/${openReport.id}`} className="font-semibold text-brand-700 hover:underline">
              Xem trao đổi
            </Link>
          )}
          <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-1 font-semibold text-rose-600 hover:underline">
            <AlertTriangle size={14} /> {openReport ? 'Bổ sung' : 'Báo vấn đề'}
          </button>
        </span>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Báo vấn đề cho ban quản trị">
        <div className="space-y-4">
          <p className="rounded-xl bg-mist p-3 text-sm text-slate-600">Đồ không ưng, hư hay sai mô tả? Không cần báo: khi nhận đồ, chọn "Trả hàng" để gửi lại và được hoàn tiền.</p>
          <Select label="Vấn đề" value={reason} onChange={(event) => setReason(event.target.value as DealProblemReason)}>
            {reasons.map((value) => (
              <option key={value} value={value}>
                {DEAL_PROBLEM_LABELS[value]}
              </option>
            ))}
          </Select>
          <TextArea
            label="Mô tả"
            rows={4}
            maxLength={2000}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Chuyện gì đã xảy ra? Thời gian, số tiền, mã vận đơn... càng rõ càng xử lý nhanh."
          />
          {reason === 'BAD_FAITH' && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
              Đính kèm ảnh chụp tin nhắn hoặc bằng chứng cho thấy bên kia cố tình phá (chốt rồi bỏ, đổi giá, không đến...). Ban quản trị
              xác nhận thì bên kia bị ghi vi phạm. Đã báo vấn đề trước khi hủy thì việc hủy không bị tính cho bạn. Báo sai sự thật có thể
              bị xử lý.
            </p>
          )}
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Ảnh chứng minh (tối đa {MAX_PHOTOS})</p>
            <div className="flex flex-wrap gap-2">
              {photos.map((photo, index) => (
                <span key={photo.url} className="relative h-16 w-16 overflow-hidden rounded-xl bg-mist">
                  <img src={photo.url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    aria-label="Bỏ ảnh"
                    onClick={() => {
                      URL.revokeObjectURL(photo.url)
                      setPhotos(photos.filter((_, i) => i !== index))
                    }}
                    className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              {photos.length < MAX_PHOTOS && (
                <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-xl border border-dashed border-slate-300 text-slate-400 hover:border-brand-400 hover:text-brand-600">
                  <ImagePlus size={20} />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file && photos.length < MAX_PHOTOS) setPhotos([...photos, { file, url: URL.createObjectURL(file) }])
                      event.target.value = ''
                    }}
                  />
                </label>
              )}
            </div>
          </div>
          {send.isError && <ErrorBox message={errorMessage(send.error)} />}
          <p className="text-xs text-slate-500">
            {request.status === 'ACCEPTED'
              ? 'Khi người mua báo vấn đề, giao dịch sẽ không tự hoàn tất và tiền chưa được chuyển cho người bán cho đến khi ban quản trị xem xét. '
              : ''}
            Ban quản trị sẽ xem giao dịch, các khoản thanh toán và tin nhắn giữa hai bên về món này.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Hủy
            </Button>
            <Button variant="danger" loading={send.isPending} disabled={message.trim().length < 10} onClick={() => send.mutate()}>
              Gửi cho ban quản trị
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
