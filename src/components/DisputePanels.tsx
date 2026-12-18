import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileWarning, Film, Headset, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { disputesApi, supportApi } from '../api/endpoints'
import type { DisputeReason, ExchangeRequest } from '../api/types'
import { errorMessage } from '../lib/errors'
import { DISPUTE_REASON_LABELS, DISPUTE_STATUS_LABELS } from '../lib/moderation'
import { EvidenceList } from './EvidenceList'
import { AttachButton, PendingAttachment } from './MessageAttachment'
import { Badge, Button, Card, Field, Select, TextArea } from './ui'

const COMPLAINT_DAYS = 3

function complaintDeadline(request: ExchangeRequest): Date | null {
  return request.completedAt ? new Date(new Date(request.completedAt).getTime() + COMPLAINT_DAYS * 86400_000) : null
}

/**
 * Photos/videos both sides keep as evidence: the seller films the packing or the hand-over, the
 * buyer films the unboxing. Available while the deal is active and during the complaint window.
 */
export function EvidencePanel({ request, isOwner, returning }: { request: ExchangeRequest; isOwner: boolean; returning?: boolean }) {
  const queryClient = useQueryClient()
  // Shares the cache with DisputePanel: while a complaint is open, evidence can still be added
  const dispute = useQuery({ queryKey: ['dispute', request.id], queryFn: async () => (await disputesApi.get(request.id)) ?? null, enabled: request.status === 'COMPLETED' })
  const disputeOpen = dispute.data?.status === 'OPEN'
  const evidence = useQuery({ queryKey: ['evidence', request.id], queryFn: () => disputesApi.evidence(request.id) })
  const [file, setFile] = useState<File | null>(null)
  const [caption, setCaption] = useState('')
  const deadline = complaintDeadline(request)
  // Time when the page opened; the server enforces the real deadline
  const [openedAt] = useState(() => Date.now())
  const canUpload = returning || request.status === 'ACCEPTED' || disputeOpen || (request.status === 'COMPLETED' && deadline !== null && deadline.getTime() > openedAt)

  const upload = useMutation({
    mutationFn: () => disputesApi.addEvidence(request.id, file!, caption.trim()),
    onSuccess: () => {
      toast.success('Đã lưu bằng chứng kèm thời gian và mã băm')
      setFile(null)
      setCaption('')
      void queryClient.invalidateQueries({ queryKey: ['escrow-case'] })
      void queryClient.invalidateQueries({ queryKey: ['evidence', request.id] })
      void queryClient.invalidateQueries({ queryKey: ['dispute', request.id] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  if (!canUpload && (evidence.data?.length ?? 0) === 0) return null

  return (
    <Card className="space-y-4">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
          <Film size={20} />
        </span>
        <div>
          <p className="font-semibold">Bằng chứng giao nhận</p>
          <p className="text-sm text-slate-500">
            {isOwner
              ? 'Quay video đóng gói hoặc lúc bàn giao (thấy rõ món đồ, số serial, tem niêm phong) để tự bảo vệ nếu bị khiếu nại sai.'
              : 'Quay video mở hàng liên tục từ lúc còn nguyên niêm phong. Đây là bằng chứng quan trọng nếu cần khiếu nại.'}{' '}
            Máy chủ ghi thời điểm tải lên và mã SHA-256 của file, nên không thể sửa sau đó.
          </p>
        </div>
      </div>

      <EvidenceList files={evidence.data ?? []} />

      {canUpload && (
        <div className="overflow-hidden rounded-2xl border border-slate-200">
          {file && <PendingAttachment file={file} onRemove={() => setFile(null)} />}
          <div className="flex items-end gap-2 p-2">
            <AttachButton onPick={setFile} disabled={upload.isPending} />
            <input
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={300}
              placeholder={isOwner ? 'VD: Đóng gói, còn tem niêm phong' : 'VD: Video mở hộp'}
              aria-label="Ghi chú bằng chứng"
              className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-400"
            />
            <Button disabled={!file} loading={upload.isPending} onClick={() => upload.mutate()}>
              Tải lên
            </Button>
          </div>
          {deadline && request.status === 'COMPLETED' && !disputeOpen && !returning && (
            <p className="border-t border-slate-100 px-3 py-2 text-xs text-slate-500">Có thể thêm bằng chứng đến {deadline.toLocaleString('vi-VN')}.</p>
          )}
        </div>
      )}
    </Card>
  )
}

/** The complaint of a completed deal: the buyer opens it, the seller answers, moderators decide. */
export function DisputePanel({ request, isOwner }: { request: ExchangeRequest; isOwner: boolean }) {
  const queryClient = useQueryClient()
  const dispute = useQuery({ queryKey: ['dispute', request.id], queryFn: async () => (await disputesApi.get(request.id)) ?? null })
  const [reason, setReason] = useState<DisputeReason>('COUNTERFEIT')
  const [description, setDescription] = useState('')
  const [response, setResponse] = useState('')
  const [opening, setOpening] = useState(false)
  const deadline = complaintDeadline(request)
  const [openedAt] = useState(() => Date.now())
  const windowOpen = deadline !== null && deadline.getTime() > openedAt

  const refresh = (message: string) => {
    void queryClient.invalidateQueries({ queryKey: ['escrow-case'] })
    void queryClient.invalidateQueries({ queryKey: ['dispute', request.id] })
    void queryClient.invalidateQueries({ queryKey: ['payment', request.id] })
    void queryClient.invalidateQueries({ queryKey: ['sim-wallet'] })
    void queryClient.invalidateQueries({ queryKey: ['evidence', request.id] })
    toast.success(message)
  }
  const open = useMutation({
    mutationFn: () => disputesApi.open(request.id, reason, description.trim()),
    onSuccess: () => {
      setOpening(false)
      refresh('Đã gửi khiếu nại. Người bán sẽ được thông báo, ban quản trị sẽ xem bằng chứng hai bên.')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const respond = useMutation({
    mutationFn: () => disputesApi.respond(request.id, response.trim()),
    onSuccess: () => refresh('Đã gửi phản hồi'),
    onError: (error) => toast.error(errorMessage(error)),
  })

  if (dispute.isPending) return null
  const current = dispute.data

  if (!current) {
    if (isOwner || !windowOpen) return null
    return (
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <ShieldAlert size={18} className="text-amber-500" /> Món đồ có vấn đề (hàng giả, không đúng mô tả…)? Bạn có thể khiếu nại đến {deadline!.toLocaleString('vi-VN')}.
          </p>
          {!opening && (
            <Button size="sm" variant="secondary" onClick={() => setOpening(true)}>
              Khiếu nại
            </Button>
          )}
        </div>
        {opening && (
          <div className="space-y-3">
            <Select label="Vấn đề" value={reason} onChange={(event) => setReason(event.target.value as DisputeReason)}>
              {(Object.entries(DISPUTE_REASON_LABELS) as [DisputeReason, string][]).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <TextArea label="Mô tả cụ thể" rows={3} maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Bạn phát hiện vấn đề gì, khi nào? Nhớ tải video mở hàng ở khung Bằng chứng bên trên." />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpening(false)}>
                Hủy
              </Button>
              <Button loading={open.isPending} disabled={description.trim().length < 10} onClick={() => open.mutate()}>
                Gửi khiếu nại
              </Button>
            </div>
          </div>
        )}
      </Card>
    )
  }

  const decided = current.status !== 'OPEN'
  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
          <FileWarning size={20} />
        </span>
        <div className="min-w-0 flex-1 basis-52">
          <p className="font-semibold">Khiếu nại: {DISPUTE_REASON_LABELS[current.reason]}</p>
          <p className="text-sm text-slate-500">Mở lúc {new Date(current.createdAt).toLocaleString('vi-VN')}</p>
        </div>
        <Badge tone={current.status === 'OPEN' ? 'amber' : current.status === 'RESOLVED_FOR_BUYER' ? 'sky' : 'violet'}>{DISPUTE_STATUS_LABELS[current.status]}</Badge>
      </div>
      <div className="rounded-xl bg-slate-50 p-3 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Người mua</p>
        <p className="whitespace-pre-line text-slate-700">{current.description}</p>
      </div>
      {current.sellerResponse ? (
        <div className="rounded-xl bg-violet-50 p-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-400">Người bán phản hồi</p>
          <p className="whitespace-pre-line text-slate-700">{current.sellerResponse}</p>
        </div>
      ) : (
        isOwner &&
        !decided && (
          <div className="space-y-2">
            <Field label="Phản hồi của bạn (chỉ gửi được một lần)" maxLength={2000} value={response} onChange={(event) => setResponse(event.target.value)} placeholder="Trình bày phía bạn; tải video đóng gói / bàn giao ở khung Bằng chứng." />
            <div className="flex justify-end">
              <Button size="sm" loading={respond.isPending} disabled={response.trim().length < 5} onClick={() => respond.mutate()}>
                Gửi phản hồi
              </Button>
            </div>
          </div>
        )
      )}
      {decided && (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          Ban quản trị đã quyết định: <b>{DISPUTE_STATUS_LABELS[current.status]}</b>
          {current.resolutionNote ? ` — ${current.resolutionNote}` : ''}
        </p>
      )}
      {!decided && <AskTheTeam disputeId={current.id} itemTitle={current.item.title} />}
      <p className="text-xs text-slate-400">
        Khi xử lý khiếu nại, ban quản trị có thể xem tin nhắn giữa hai bạn về món này. Mỗi lần xem đều được ghi lại.
      </p>
    </Card>
  )
}

/** Each side talks to the moderation team privately about the complaint (repeat messages join one conversation). */
function AskTheTeam({ disputeId, itemTitle }: { disputeId: number; itemTitle: string }) {
  const navigate = useNavigate()
  const [writing, setWriting] = useState(false)
  const [message, setMessage] = useState('')
  const send = useMutation({
    mutationFn: () => supportApi.open(`Khiếu nại #${disputeId}: ${itemTitle}`.slice(0, 200), message.trim(), { disputeId }),
    onSuccess: (ticket) => navigate(`/support/${ticket.id}`),
    onError: (error) => toast.error(errorMessage(error)),
  })

  if (!writing) {
    return (
      <Button size="sm" variant="secondary" onClick={() => setWriting(true)}>
        <Headset size={16} /> Nhắn ban quản trị về khiếu nại này
      </Button>
    )
  }
  return (
    <div className="space-y-2 rounded-xl bg-slate-50 p-3">
      <TextArea
        label="Tin nhắn cho ban quản trị (bên kia không đọc được)"
        rows={3}
        maxLength={2000}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        placeholder="Bạn muốn bổ sung thông tin gì? Có thể gửi thêm ảnh/video trong cuộc trò chuyện."
      />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setWriting(false)}>
          Hủy
        </Button>
        <Button size="sm" loading={send.isPending} disabled={!message.trim()} onClick={() => send.mutate()}>
          Gửi
        </Button>
      </div>
    </div>
  )
}
