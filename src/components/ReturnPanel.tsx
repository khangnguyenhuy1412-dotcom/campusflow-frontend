import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, PackageCheck, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { disputesApi, exchangesApi } from '../api/endpoints'
import type { ExchangeRequest, ReturnReason } from '../api/types'
import { errorMessage } from '../lib/errors'
import { formatDateTime } from '../lib/format'
import { CARRIERS, RETURN_REASON_LABELS, returnRefundDeadline } from '../lib/returns'
import { Button, Card, Field, Select, TextArea } from './ui'

type Update = (updated: ExchangeRequest) => void

/** The buyer's choice instead of "Nhận hàng": pick a reason, then the return panel takes over. */
export function ReturnChoice({ request, onDone }: { request: ExchangeRequest; onDone: Update }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<ReturnReason>('NOT_AS_DESCRIBED')
  const [note, setNote] = useState('')
  const start = useMutation({
    mutationFn: () => exchangesApi.requestReturn(request.id, reason, note.trim()),
    onSuccess: (updated) => {
      toast.success('Đã báo trả hàng cho người bán. Làm tiếp các bước bên dưới.')
      onDone(updated)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  if (!open) {
    return (
      <Button variant="secondary" className="w-full" onClick={() => setOpen(true)}>
        <Undo2 size={16} /> Trả hàng
      </Button>
    )
  }
  return (
    <div className="space-y-3 rounded-xl border border-line p-3">
      <p className="text-sm text-slate-600">
        Bạn gửi trả món đồ và <b>tự chịu phí gửi trả</b>. Người bán nhận lại đúng như lúc giao thì bạn được hoàn tiền. Số lần trả hàng sẽ hiện cho người bán sau thấy.
      </p>
      <Select label="Lý do" value={reason} onChange={(event) => setReason(event.target.value as ReturnReason)}>
        {(Object.entries(RETURN_REASON_LABELS) as [ReturnReason, string][]).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <TextArea label="Ghi chú cho người bán (không bắt buộc)" rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Thôi
        </Button>
        <Button loading={start.isPending} onClick={() => window.confirm('Trả lại món đồ này? Không thể chuyển lại thành "Nhận hàng".') && start.mutate()}>
          Xác nhận trả hàng
        </Button>
      </div>
    </div>
  )
}

/** A return in progress, for both sides. */
export function ReturnPanel({ request, isOwner, onDone }: { request: ExchangeRequest; isOwner: boolean; onDone: Update }) {
  const itemReturn = request.itemReturn!
  const shipping = request.deliveryMethod === 'SHIPPING'
  return (
    <Card className="space-y-4">
      <h2 className="flex items-center gap-2 font-semibold">
        <Undo2 size={18} className="text-brand-600" /> Trả hàng
      </h2>
      <div className="space-y-1 rounded-xl bg-mist p-3 text-sm text-slate-700">
        <p>
          {isOwner ? request.requester.fullName : 'Bạn'} chọn trả hàng lúc {formatDateTime(itemReturn.requestedAt)}. Lý do: <b>{itemReturn.reasonLabel}</b>
        </p>
        {itemReturn.note && <p className="whitespace-pre-line text-slate-600">"{itemReturn.note}"</p>}
        {itemReturn.sentAt && (
          <p>
            Đã gửi trả lúc {formatDateTime(itemReturn.sentAt)}
            {itemReturn.trackingCode && ` qua ${itemReturn.carrier}, mã vận đơn ${itemReturn.trackingCode}`}.
          </p>
        )}
      </div>
      {itemReturn.disputedAt ? (
        <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            Người bán báo hàng trả về không đúng. Ban quản trị đang so ảnh/video lúc gửi trả và lúc mở hàng của hai bên; tiền được giữ
            đến khi có quyết định.
            {itemReturn.disputeNote && <span className="mt-1 block italic">Người bán ghi: “{itemReturn.disputeNote}”</span>}
          </span>
        </p>
      ) : isOwner ? (
        <SellerReturnActions request={request} onDone={onDone} />
      ) : (
        <BuyerReturnSteps request={request} shipping={shipping} onDone={onDone} />
      )}
    </Card>
  )
}

function BuyerReturnSteps({ request, shipping, onDone }: { request: ExchangeRequest; shipping: boolean; onDone: Update }) {
  const itemReturn = request.itemReturn!
  const evidence = useQuery({ queryKey: ['evidence', request.id], queryFn: () => disputesApi.evidence(request.id) })
  const packed = (evidence.data ?? []).some(
    (file) => file.party === 'BUYER' && new Date(file.createdAt).getTime() >= new Date(itemReturn.requestedAt).getTime() - 1000,
  )
  const [carrier, setCarrier] = useState(CARRIERS[0])
  const [otherCarrier, setOtherCarrier] = useState('')
  const [tracking, setTracking] = useState('')
  const carrierName = carrier === 'Khác' ? otherCarrier.trim() : carrier
  const code = tracking.trim()
  const codeInvalid = code.length > 0 && !/^[A-Za-z0-9._-]{4,60}$/.test(code)
  const sent = useMutation({
    mutationFn: () => (shipping ? exchangesApi.returnSent(request.id, carrierName, code) : exchangesApi.returnSent(request.id)),
    onSuccess: (updated) => {
      toast.success('Đã báo gửi trả. Người bán sẽ xác nhận khi nhận lại.')
      onDone(updated)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  if (itemReturn.sentAt) {
    return (
      <p className="text-sm text-slate-600">
        Chờ {request.owner.fullName} xác nhận đã nhận lại. Nếu họ không phản hồi, bạn được hoàn tiền tự động lúc {formatDateTime(returnRefundDeadline(itemReturn.sentAt))}.
      </p>
    )
  }
  if (!shipping) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-slate-600">Hẹn {request.owner.fullName} để trao lại món đồ tận tay, rồi bấm nút dưới. Nên chụp ảnh món đồ lúc trả ở khung Bằng chứng.</p>
        <Button className="w-full" loading={sent.isPending} onClick={() => window.confirm('Bạn đã trao lại món đồ cho người bán?') && sent.mutate()}>
          <PackageCheck size={16} /> Đã trả lại tận tay
        </Button>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-600">
        <li className={packed ? 'text-emerald-700' : undefined}>
          Chụp ảnh hoặc quay video món đồ lúc đóng gói ở khung <b>Bằng chứng giao nhận</b> {packed ? '(đã có)' : '(bắt buộc)'}.
        </li>
        <li>Gửi hàng về cho người bán (bạn trả phí ship), rồi nhập mã vận đơn bên dưới.</li>
      </ol>
      <div className="grid gap-2 sm:grid-cols-2">
        <Select value={carrier} onChange={(event) => setCarrier(event.target.value)} aria-label="Đơn vị vận chuyển">
          {[...CARRIERS, 'Khác'].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </Select>
        {carrier === 'Khác' && (
          <Field value={otherCarrier} maxLength={60} onChange={(event) => setOtherCarrier(event.target.value)} placeholder="Tên đơn vị vận chuyển" aria-label="Tên đơn vị vận chuyển" />
        )}
        <Field
          value={tracking}
          maxLength={60}
          onChange={(event) => setTracking(event.target.value)}
          placeholder="Mã vận đơn gửi trả"
          aria-label="Mã vận đơn gửi trả"
          error={codeInvalid ? 'Chỉ gồm chữ, số, dấu chấm, gạch ngang hoặc gạch dưới' : undefined}
          className={carrier === 'Khác' ? 'sm:col-span-2' : undefined}
        />
      </div>
      <Button
        className="w-full"
        loading={sent.isPending}
        disabled={!packed || !carrierName || code.length < 4 || codeInvalid}
        title={!packed ? 'Thêm ảnh/video lúc đóng gói trước' : undefined}
        onClick={() => window.confirm(`Xác nhận đã gửi trả qua ${carrierName}, mã ${code}?`) && sent.mutate()}
      >
        <PackageCheck size={16} /> Đã gửi trả
      </Button>
    </div>
  )
}

function SellerReturnActions({ request, onDone }: { request: ExchangeRequest; onDone: Update }) {
  const queryClient = useQueryClient()
  const itemReturn = request.itemReturn!
  const [disputing, setDisputing] = useState(false)
  const [message, setMessage] = useState('')
  const received = useMutation({
    mutationFn: () => exchangesApi.returnReceived(request.id),
    onSuccess: (updated) => {
      toast.success('Đã xác nhận nhận lại hàng. Người mua sẽ được hoàn tiền.')
      onDone(updated)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const dispute = useMutation({
    mutationFn: () => exchangesApi.returnDispute(request.id, message.trim()),
    onSuccess: (updated) => {
      toast.success('Đã gửi cho ban quản trị (mục Trả hàng). Tiền được giữ đến khi có quyết định.')
      void queryClient.invalidateQueries({ queryKey: ['evidence', request.id] })
      onDone(updated)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        {itemReturn.sentAt
          ? `Khi nhận lại, hãy quay video lúc mở hàng. Nếu bạn không phản hồi, người mua được hoàn tiền tự động lúc ${formatDateTime(returnRefundDeadline(itemReturn.sentAt))}.`
          : 'Người mua đang gửi trả (họ tự chịu phí ship). Khi nhận lại, hãy quay video lúc mở hàng.'}
      </p>
      <Button className="w-full" loading={received.isPending} onClick={() => window.confirm('Bạn đã nhận lại món đồ đúng như lúc giao? Người mua sẽ được hoàn tiền.') && received.mutate()}>
        <PackageCheck size={16} /> Đã nhận lại hàng
      </Button>
      {disputing ? (
        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/50 p-3">
          <p className="text-sm text-slate-600">Tải ảnh/video lúc mở hàng trả về ở khung Bằng chứng trước (bắt buộc), rồi mô tả điểm khác so với lúc giao.</p>
          <TextArea rows={3} maxLength={500} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ví dụ: hàng trả về bị gãy 2 phím, lúc giao còn nguyên (xem video đóng gói)" />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDisputing(false)}>
              Thôi
            </Button>
            <Button variant="danger" loading={dispute.isPending} disabled={message.trim().length < 10} onClick={() => dispute.mutate()}>
              Gửi ban quản trị
            </Button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setDisputing(true)} className="flex items-center gap-1 text-sm font-semibold text-rose-600 hover:underline">
          <AlertTriangle size={14} /> Hàng trả về không đúng
        </button>
      )}
    </div>
  )
}
