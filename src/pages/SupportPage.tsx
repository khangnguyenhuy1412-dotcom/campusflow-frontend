import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Headset, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { supportApi } from '../api/endpoints'
import type { SupportTicket } from '../api/types'
import { SupportThread } from '../components/SupportThread'
import { Badge, Button, EmptyState, ErrorBox, Field, Modal, Skeleton, TextArea } from '../components/ui'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { timeAgo } from '../lib/format'

/** /support and /support/:id: a student's conversations with the CampusFlow team. */
export function SupportPage() {
  const id = Number(useParams().id) || null
  const [creating, setCreating] = useState(false)
  const tickets = useQuery({ queryKey: ['support', 'list', 'mine'], queryFn: () => supportApi.list(undefined) })

  return (
    <div className="-mt-2 grid h-[calc(100dvh-9.5rem)] overflow-hidden rounded-3xl border border-slate-200/80 bg-surface shadow-sm lg:h-[calc(100dvh-8rem)] lg:grid-cols-[22rem_1fr]">
      <aside className={cn('flex min-h-0 flex-col border-r border-slate-100', id !== null && 'hidden lg:flex')}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h1 className="text-lg font-bold">Hỗ trợ</h1>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={14} /> Yêu cầu mới
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {tickets.isPending ? (
            <div className="space-y-2 p-3">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          ) : tickets.isError ? (
            <div className="p-4">
              <ErrorBox message={errorMessage(tickets.error)} />
            </div>
          ) : tickets.data.content.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-500">
              Gặp vấn đề với giao dịch, bị khóa nhầm hay cần giải thích một báo cáo? Gửi yêu cầu, đội ngũ CampusFlow sẽ trả lời tại đây.
            </p>
          ) : (
            tickets.data.content.map((ticket) => <TicketRow key={ticket.id} ticket={ticket} active={ticket.id === id} to={`/support/${ticket.id}`} />)
          )}
        </div>
      </aside>
      <section className={cn('flex min-h-0 flex-col', id === null && 'hidden lg:flex')}>
        {id ? (
          <SupportThread key={id} ticketId={id} api={supportApi} staffView={false} backTo="/support" />
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState icon={<Headset size={26} />} title="Chọn một yêu cầu hỗ trợ" description="Hoặc tạo yêu cầu mới, chúng tôi thường phản hồi trong ngày." />
          </div>
        )}
      </section>
      <NewTicketModal open={creating} onClose={() => setCreating(false)} />
    </div>
  )
}

export function TicketRow({ ticket, active, to, showUser = false }: { ticket: SupportTicket; active: boolean; to: string; showUser?: boolean }) {
  return (
    <Link to={to} className={cn('block border-b border-slate-50 px-4 py-3 transition', active ? 'bg-brand-50' : 'hover:bg-slate-50')}>
      <div className="flex items-center justify-between gap-2">
        <p className={cn('truncate text-sm', ticket.unreadCount ? 'font-bold' : 'font-medium')}>{ticket.subject}</p>
        {ticket.unreadCount > 0 ? (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 text-[10px] font-bold text-white">{ticket.unreadCount}</span>
        ) : (
          ticket.status === 'CLOSED' && <Badge className="shrink-0">Đã đóng</Badge>
        )}
      </div>
      <p className="mt-0.5 truncate text-xs text-slate-500">
        {showUser ? `${ticket.user.fullName} · ` : ''}#{ticket.id} · {timeAgo(ticket.lastMessageAt ?? ticket.createdAt)}
      </p>
    </Link>
  )
}

function NewTicketModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!subject.trim() || !message.trim()) return
    setPending(true)
    try {
      const ticket = await supportApi.open(subject.trim(), message.trim())
      await queryClient.invalidateQueries({ queryKey: ['support', 'list'] })
      setSubject('')
      setMessage('')
      onClose()
      navigate(`/support/${ticket.id}`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Gửi yêu cầu hỗ trợ">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Chủ đề" maxLength={200} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="VD: Người mua không đến nhận hàng" />
        <TextArea label="Nội dung" rows={5} maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Mô tả vấn đề, kèm mã giao dịch hoặc link tin đăng nếu có." />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" loading={pending} disabled={!subject.trim() || !message.trim()}>
            Gửi
          </Button>
        </div>
      </form>
    </Modal>
  )
}
