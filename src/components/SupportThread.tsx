import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Headset, Loader2, Lock, SendHorizontal, Sparkles } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import type { SupportMessage, SupportTicket } from '../api/types'
import { onSupportMessage } from '../realtime/events'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { formatTime, timeAgo } from '../lib/format'
import { AttachButton, AttachmentView, PendingAttachment } from './MessageAttachment'
import { StaffDealContext } from './StaffDealContext'
import { Avatar, Badge, Button, ErrorBox, Spinner } from './ui'

interface TicketApi {
  get: (id: number) => Promise<SupportTicket>
  messages: (id: number) => Promise<SupportMessage[]>
  send: (id: number, content: string) => Promise<SupportMessage>
  sendAttachment: (id: number, file: File, caption: string) => Promise<SupportMessage>
  markRead: (id: number) => Promise<void>
  close: (id: number) => Promise<SupportTicket>
}

/**
 * One support conversation. Students see every staff reply as "Đội hỗ trợ CampusFlow";
 * staff (`staffView`) see who wrote what.
 */
/**
 * @param onBack      shown instead of the back link when the thread is embedded (the help bubble)
 * @param suggestDraft staff only: asks the AI for a reply draft that fills the box (staff edit and send it)
 */
export function SupportThread({ ticketId, api, staffView, backTo, onBack, suggestDraft }: {
  ticketId: number
  api: TicketApi
  staffView: boolean
  backTo: string
  onBack?: () => void
  suggestDraft?: (ticketId: number) => Promise<string>
}) {
  const queryClient = useQueryClient()
  const ticket = useQuery({ queryKey: ['support', 'ticket', staffView, ticketId], queryFn: () => api.get(ticketId) })
  const history = useQuery({ queryKey: ['support', 'messages', staffView, ticketId], queryFn: () => api.messages(ticketId), staleTime: Infinity })
  const [live, setLive] = useState<SupportMessage[]>([])
  const [draft, setDraft] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const markRead = useRef(() => {
    void api.markRead(ticketId).then(() => queryClient.invalidateQueries({ queryKey: ['support', 'list'] }))
  })
  useEffect(() => {
    markRead.current()
    return onSupportMessage((message) => {
      if (message.ticketId !== ticketId) return
      setLive((current) => (current.some((existing) => existing.id === message.id) ? current : [...current, message]))
      markRead.current()
    })
  }, [ticketId])

  const send = useMutation({
    mutationFn: ({ content, attachment }: { content: string; attachment: File | null }) =>
      attachment ? api.sendAttachment(ticketId, attachment, content) : api.send(ticketId, content),
    onSuccess: (message) => setLive((current) => (current.some((existing) => existing.id === message.id) ? current : [...current, message])),
    onError: (error, { content, attachment }) => {
      setDraft(content)
      setFile(attachment)
      toast.error(errorMessage(error))
    },
  })
  const drafting = useMutation({
    mutationFn: () => suggestDraft!(ticketId),
    onSuccess: (text) => setDraft(text),
    onError: (error) => toast.error(errorMessage(error)),
  })
  const close = useMutation({
    mutationFn: () => api.close(ticketId),
    onSuccess: (updated) => {
      queryClient.setQueryData(['support', 'ticket', staffView, ticketId], updated)
      void queryClient.invalidateQueries({ queryKey: ['support', 'list'] })
      toast.success('Đã đóng yêu cầu hỗ trợ')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const older = [...(history.data ?? [])].sort((a, b) => a.id - b.id)
  const seen = new Set(older.map((message) => message.id))
  const messages = [...older, ...live.filter((message) => !seen.has(message.id))]

  function scrollToBottom() {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }
  useLayoutEffect(scrollToBottom, [messages.length])

  function submit(event: FormEvent) {
    event.preventDefault()
    const content = draft.trim()
    if ((!content && !file) || send.isPending) return
    setDraft('')
    setFile(null)
    send.mutate({ content, attachment: file })
  }

  const info = ticket.data
  const closed = info?.status === 'CLOSED'

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        {onBack ? (
          <button type="button" onClick={onBack} className="rounded-lg p-1 text-slate-500 hover:bg-mist" aria-label="Quay lại">
            <ArrowLeft size={20} />
          </button>
        ) : (
          <Link to={backTo} className="rounded-lg p-1 text-slate-500 hover:bg-mist lg:hidden" aria-label="Quay lại">
            <ArrowLeft size={20} />
          </Link>
        )}
        {info ? (
          <>
            {staffView ? (
              <Avatar name={info.user.fullName} url={info.user.avatarUrl} size={40} />
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-gradient text-white">
                <Headset size={18} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{info.subject}</p>
              <p className="truncate text-xs text-slate-500">
                {staffView ? `${info.user.fullName} · ` : ''}#{info.id} · mở {timeAgo(info.createdAt)}
                {info.relatedReportId ? ` · liên quan báo cáo #${info.relatedReportId}` : ''}
                {info.relatedDisputeId && !staffView ? ` · về khiếu nại #${info.relatedDisputeId}` : ''}
              </p>
              {info.relatedExchangeId && !staffView && (
                <Link to={`/exchanges/${info.relatedExchangeId}`} className="text-xs font-medium text-brand-700 hover:underline">
                  Xem giao dịch #{info.relatedExchangeId} →
                </Link>
              )}
              {/* Staff jump from the conversation to the complaint it is about */}
              {info.relatedDisputeId && staffView && (
                <Link to={`/admin/disputes?open=${info.relatedDisputeId}`} className="text-xs font-medium text-amber-700 hover:underline">
                  Mở khiếu nại #{info.relatedDisputeId} →
                </Link>
              )}
            </div>
            {closed ? (
              <Badge>
                <Lock size={12} /> Đã đóng
              </Badge>
            ) : (
              <Button size="sm" variant="secondary" loading={close.isPending} onClick={() => window.confirm('Đóng yêu cầu này?') && close.mutate()}>
                Đóng
              </Button>
            )}
          </>
        ) : ticket.isError ? (
          <ErrorBox message={errorMessage(ticket.error)} />
        ) : (
          <Spinner className="py-0" />
        )}
      </header>
      {staffView && info?.relatedExchangeId && <StaffDealContext exchangeId={info.relatedExchangeId} />}

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-mist/60 px-4 py-4">
        {history.isPending ? (
          <Spinner />
        ) : (
          messages.map((message) => {
            const mine = staffView ? message.fromStaff : !message.fromStaff
            return (
              <div key={message.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
                <span className="mb-1 px-1 text-xs text-slate-400">
                  {message.fromStaff && !staffView ? 'Đội hỗ trợ CampusFlow' : message.senderName} · {formatTime(message.createdAt)}
                </span>
                <div
                  className={cn(
                    'max-w-[80%] whitespace-pre-line break-words rounded-2xl text-sm shadow-sm',
                    message.attachmentUrl ? 'p-1.5' : 'px-3.5 py-2',
                    mine ? 'rounded-br-md bg-brand-gradient text-white' : 'rounded-bl-md bg-surface text-slate-800 ring-1 ring-slate-100',
                  )}
                >
                  {message.attachmentUrl && message.attachmentType && <AttachmentView url={message.attachmentUrl} type={message.attachmentType} onLoad={scrollToBottom} />}
                  {message.attachmentUrl ? message.content && <span className="block px-2 pt-1.5">{message.content}</span> : message.content}
                </div>
              </div>
            )
          })
        )}
      </div>

      {closed ? (
        <p className="border-t border-line p-4 text-center text-sm text-slate-500">Yêu cầu đã đóng. Mở yêu cầu mới nếu bạn cần hỗ trợ thêm.</p>
      ) : (
        <>
          {file && <PendingAttachment file={file} onRemove={() => setFile(null)} />}
          {staffView && suggestDraft && (
            <div className="flex items-center gap-2 border-t border-line px-3 pt-2 text-xs text-slate-500">
              <Button size="sm" variant="ghost" loading={drafting.isPending} onClick={() => drafting.mutate()}>
                <Sparkles size={14} /> Gợi ý trả lời bằng AI
              </Button>
              <span>AI chỉ soạn nháp, bạn sửa rồi mới gửi.</span>
            </div>
          )}
          <form onSubmit={submit} className="flex items-end gap-2 border-t border-line p-3">
            <AttachButton onPick={setFile} disabled={send.isPending} />
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
              }}
              rows={1}
              maxLength={2000}
              placeholder={file ? 'Thêm chú thích (không bắt buộc)...' : staffView ? 'Trả lời sinh viên...' : 'Nhập nội dung, có thể gửi kèm ảnh/video...'}
              aria-label="Tin nhắn"
              className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-mist px-4 py-2.5 text-sm outline-none focus:border-brand-300 focus:bg-surface focus:ring-4 focus:ring-brand-500/10"
            />
            <button
              type="submit"
              disabled={(!draft.trim() && !file) || send.isPending}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-white transition hover:bg-brand-700 disabled:opacity-40"
              aria-label="Gửi"
            >
              {send.isPending ? <Loader2 size={18} className="animate-spin" /> : <SendHorizontal size={18} />}
            </button>
          </form>
        </>
      )}
    </div>
  )
}
