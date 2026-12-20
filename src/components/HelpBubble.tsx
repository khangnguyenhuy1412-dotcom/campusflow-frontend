import { useMutation, useQuery } from '@tanstack/react-query'
import { Bot, Headset, Inbox, MessageCircleQuestion, Plus, RotateCcw, SendHorizontal, ShieldCheck, Sparkles, X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { assetUrl } from '../api/client'
import { assistantApi, staffSupportApi, supportApi } from '../api/endpoints'
import type { AssistantTurn, ItemSummary } from '../api/types'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { priceLabel, timeAgo } from '../lib/format'
import { contextFromPath, STAFF_ASSISTANT_EVENT, type StaffAssistantRequest } from '../lib/staffAssistant'
import { assistantContextFromPath, STUDENT_ASSISTANT_EVENT } from '../lib/studentAssistant'
import { AssistantText } from './AssistantText'
import { StaffAssistantChat } from './StaffAssistantChat'
import { SupportThread } from './SupportThread'
import { Button, Spinner, TextArea } from './ui'

/** One line of the assistant conversation as shown; only role and content go back to the server. */
interface ChatLine extends AssistantTurn {
  items?: ItemSummary[]
  suggestStaff?: boolean
}

const STORAGE_KEY = 'cf-assistant-chat'
const MAX_HISTORY = 19 // the server accepts 20 turns; keep an odd number so the history ends with the question
const HIDDEN_ON = [/^\/chat/, /^\/support/] // pages that already are a chat; the bubble would cover their input

function loadLines(): ChatLine[] {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY)
    return saved ? (JSON.parse(saved) as ChatLine[]) : []
  } catch {
    return []
  }
}

function saveLines(lines: ChatLine[]) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(lines.slice(-40)))
  } catch {
    // private mode or storage full: the conversation simply is not kept across reloads
  }
}

function BubbleShell({ open, onToggle, badge, label, children }: { open: boolean; onToggle: () => void; badge?: number; label: string; children: ReactNode }) {
  return (
    <>
      {open && (
        <section
          aria-label={label}
          className="help-window fixed bottom-36 right-3 z-30 flex h-[min(560px,calc(100dvh-11rem))] w-[min(390px,calc(100vw-1.5rem))] animate-pop-in flex-col overflow-hidden rounded-3xl border border-slate-200 bg-surface shadow-2xl lg:bottom-24 lg:right-6"
        >
          {children}
        </section>
      )}
      <button
        onClick={onToggle}
        aria-label={open ? 'Đóng hỗ trợ' : label}
        aria-expanded={open}
        className="help-trigger fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-2 z-30 flex size-11 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg ring-2 ring-surface transition hover:bg-brand-500 active:scale-95 lg:bottom-6 lg:right-6 lg:size-14"
      >
        {open ? <X size={24} /> : <MessageCircleQuestion size={26} />}
        {!open && badge ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {badge > 99 ? '99+' : badge}
          </span>
        ) : null}
      </button>
    </>
  )
}

/** Students: the AI assistant, and a direct line to the moderation team. Moderators also get the staff assistant. */
export function HelpBubble({ moderator = false }: { moderator?: boolean }) {
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const status = useQuery({ queryKey: ['assistant', 'status'], queryFn: assistantApi.status, staleTime: Infinity })
  const aiOn = status.data?.enabled ?? false
  const [tab, setTab] = useState<'ai' | 'staff' | 'mod' | null>(null)
  const [handoff, setHandoff] = useState('')
  const [studentQuestion, setStudentQuestion] = useState<string | null>(null)
  const activeTab = tab ?? (aiOn ? 'ai' : 'staff')
  const openStaffAssistant = useCallback(() => {
    setOpen(true)
    setTab('mod')
  }, [])
  const staffAssistant = useStaffAssistantState(moderator && aiOn, openStaffAssistant)

  useEffect(() => {
    if (!aiOn) return
    function handle(event: Event) {
      setStudentQuestion((event as CustomEvent<string>).detail)
      setOpen(true)
      setTab('ai')
    }
    window.addEventListener(STUDENT_ASSISTANT_EVENT, handle)
    return () => window.removeEventListener(STUDENT_ASSISTANT_EVENT, handle)
  }, [aiOn])

  if (HIDDEN_ON.some((pattern) => pattern.test(location.pathname))) return null

  return (
    <BubbleShell open={open} onToggle={() => setOpen((value) => !value)} label="Hỗ trợ">
      <header className="flex items-center gap-1 border-b border-line p-2">
        {aiOn && (
          <TabButton active={activeTab === 'ai'} onClick={() => setTab('ai')}>
            <Sparkles size={15} /> Trợ lý AI
          </TabButton>
        )}
        {moderator && aiOn && (
          <TabButton active={activeTab === 'mod'} onClick={() => setTab('mod')}>
            <ShieldCheck size={15} /> Quản trị AI
          </TabButton>
        )}
        <TabButton active={activeTab === 'staff'} onClick={() => setTab('staff')}>
          <Headset size={15} /> Ban quản trị
        </TabButton>
      </header>
      {activeTab === 'mod' && moderator && aiOn ? (
        <StaffAssistantChat {...staffAssistant} />
      ) : activeTab === 'ai' && aiOn ? (
        <AssistantChat
          pendingQuestion={studentQuestion}
          onQuestionUsed={() => setStudentQuestion(null)}
          onHandoff={(question) => {
            setHandoff(question)
            setTab('staff')
          }}
        />
      ) : (
        <StaffChat initialMessage={handoff} onUsed={() => setHandoff('')} />
      )}
    </BubbleShell>
  )
}

/**
 * The case the staff assistant looks at: what a page asked about ("Hỏi trợ lý về vụ này"), else
 * what the current page shows. Pages ask through a window event, which also opens the bubble.
 */
function useStaffAssistantState(enabled: boolean, open: () => void) {
  const location = useLocation()
  const [requested, setRequested] = useState<(StaffAssistantRequest & { path: string }) | null>(null)
  const [dismissedPath, setDismissedPath] = useState<string | null>(null)
  const [question, setQuestion] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return
    function handle(event: Event) {
      const request = (event as CustomEvent<StaffAssistantRequest>).detail
      setRequested({ ...request, path: window.location.pathname })
      setQuestion(request.question ?? null)
      open()
    }
    window.addEventListener(STAFF_ASSISTANT_EVENT, handle)
    return () => window.removeEventListener(STAFF_ASSISTANT_EVENT, handle)
  }, [enabled, open])

  const fromPage = dismissedPath === location.pathname ? null : contextFromPath(location.pathname)
  const active = requested && requested.path === location.pathname ? requested : fromPage
  return {
    context: active?.context ?? null,
    contextLabel: active?.label ?? null,
    pendingQuestion: question,
    onQuestionUsed: () => setQuestion(null),
    onClearContext: () => {
      setRequested(null)
      setDismissedPath(location.pathname)
    },
  }
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition', active ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-mist')}
    >
      {children}
    </button>
  )
}

function AssistantChat({
  onHandoff,
  pendingQuestion,
  onQuestionUsed,
}: {
  onHandoff: (question: string) => void
  pendingQuestion: string | null
  onQuestionUsed: () => void
}) {
  const location = useLocation()
  const [lines, setLines] = useState<ChatLine[]>(loadLines)
  const [draft, setDraft] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const context = assistantContextFromPath(location.pathname)
  const itemId = context.itemId

  useEffect(() => saveLines(lines), [lines])
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  })

  const ask = useMutation({
    mutationFn: (history: ChatLine[]) => {
      let turns = history.slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content }))
      while (turns.length && turns[0].role !== 'user') turns = turns.slice(1)
      return assistantApi.chat(turns, context)
    },
    onSuccess: (answer) =>
      setLines((current) => [...current, { role: 'assistant', content: answer.reply, items: answer.items, suggestStaff: answer.suggestStaff }]),
    onError: (error) => {
      // Drop the unanswered question so the next one keeps the turns alternating
      setLines((current) => current.slice(0, -1))
      toast.error(errorMessage(error))
    },
  })

  function send(text: string) {
    const question = text.trim()
    if (!question || ask.isPending) return
    const next: ChatLine[] = [...lines, { role: 'user', content: question.slice(0, 2000) }]
    setLines(next)
    setDraft('')
    ask.mutate(next)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    send(draft)
  }

  // A page asked a question ("Hỏi AI về món này"): send it once the chat is idle
  useEffect(() => {
    if (pendingQuestion && !ask.isPending) {
      onQuestionUsed()
      send(pendingQuestion)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run when a new question arrives
  }, [pendingQuestion])

  const suggestions = itemId
    ? ['Người bán món này có uy tín không?', 'Giá món này có hợp lý không?', 'Làm sao để mua món này?']
    : context.exchangeId
      ? ['Giao dịch này đang ở bước nào?', 'Mình cần làm gì tiếp theo?', 'Nếu có vấn đề thì làm sao?']
      : ['Tìm giáo trình Giải tích 1 giá rẻ', 'Có đồ nấu ăn cho phòng trọ không?', 'Làm sao để khiếu nại?']
  const lastQuestion = [...lines].reverse().find((line) => line.role === 'user')?.content ?? ''

  return (
    <>
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-mist/60 p-3">
        {lines.length === 0 && (
          <div className="space-y-3 rounded-2xl bg-surface p-3 text-sm text-slate-600 ring-1 ring-slate-100">
            <p className="flex items-center gap-2 font-semibold text-slate-800">
              <Bot size={18} className="text-brand-600" /> Trợ lý CampusFlow
            </p>
            <p>Mình giúp bạn tìm đồ, xem người bán có uy tín không, và chỉ cách dùng CampusFlow.</p>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((suggestion) => (
                <button key={suggestion} onClick={() => send(suggestion)} className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100">
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
        {lines.map((line, index) =>
          line.role === 'user' ? (
            <div key={index} className="flex justify-end">
              <p className="max-w-[85%] whitespace-pre-line break-words rounded-2xl rounded-br-md bg-brand-gradient px-3.5 py-2 text-sm text-white">{line.content}</p>
            </div>
          ) : (
            <div key={index} className="space-y-2">
              <div className="max-w-[92%] whitespace-pre-line break-words rounded-2xl rounded-bl-md bg-surface px-3.5 py-2 text-sm text-slate-800 ring-1 ring-slate-100">
                <AssistantText text={line.content} linkItems />
              </div>
              {line.items && line.items.length > 0 && (
                <div className="space-y-1.5">
                  {line.items.map((item) => (
                    <ItemRow key={item.id} item={item} />
                  ))}
                </div>
              )}
              {line.suggestStaff && (
                <Button size="sm" variant="secondary" onClick={() => onHandoff(lastQuestion)}>
                  <Headset size={15} /> Gặp ban quản trị
                </Button>
              )}
            </div>
          ),
        )}
        {ask.isPending && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Spinner className="py-0" /> Trợ lý đang tìm…
          </div>
        )}
      </div>
      <form onSubmit={submit} className="space-y-1.5 border-t border-line p-2.5">
        <div className="flex items-end gap-2">
          {lines.length > 0 && (
            <button type="button" onClick={() => setLines([])} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-mist" aria-label="Cuộc trò chuyện mới" title="Cuộc trò chuyện mới">
              <RotateCcw size={17} />
            </button>
          )}
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
            }}
            rows={1}
            maxLength={2000}
            placeholder="Hỏi trợ lý…"
            aria-label="Câu hỏi cho trợ lý"
            className="max-h-28 min-h-10 flex-1 resize-none rounded-2xl border border-line bg-mist px-3.5 py-2 text-sm outline-none focus:border-brand-300 focus:bg-surface"
          />
          <button type="submit" disabled={!draft.trim() || ask.isPending} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white disabled:opacity-40" aria-label="Gửi">
            <SendHorizontal size={17} />
          </button>
        </div>
        <p className="px-1 text-xs leading-snug text-slate-400">Trợ lý AI có thể sai. Câu hỏi được xử lý bởi dịch vụ AI bên ngoài (Anthropic).</p>
      </form>
    </>
  )
}

function ItemRow({ item }: { item: ItemSummary }) {
  return (
    <Link to={`/items/${item.id}`} className="flex items-center gap-2.5 rounded-xl bg-surface p-2 ring-1 ring-slate-100 transition hover:ring-brand-200">
      <span className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">
        {item.thumbnailUrl && <img src={assetUrl(item.thumbnailUrl) ?? undefined} alt="" className="h-full w-full object-cover" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{item.title}</span>
        <span className="block text-xs font-semibold text-brand-700">{priceLabel(item.itemType, item.price)}</span>
      </span>
    </Link>
  )
}

/** Students talk to the moderation team: pick an open conversation or start one, without leaving the page. */
function StaffChat({ initialMessage, onUsed }: { initialMessage: string; onUsed: () => void }) {
  const location = useLocation()
  const tickets = useQuery({ queryKey: ['support', 'list', 'OPEN', 'bubble'], queryFn: () => supportApi.list('OPEN') })
  const [ticketId, setTicketId] = useState<number | null>(null)
  const [starting, setStarting] = useState(Boolean(initialMessage))
  const [message, setMessage] = useState(initialMessage)

  const open = useMutation({
    mutationFn: () => {
      const text = message.trim()
      const subject = text.length > 60 ? `${text.slice(0, 57)}…` : text
      return supportApi.open(subject, `${text}\n\n(Gửi từ trang ${location.pathname})`)
    },
    onSuccess: (ticket) => {
      setTicketId(ticket.id)
      setStarting(false)
      setMessage('')
      onUsed()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  if (ticketId !== null) {
    return (
      <div className="min-h-0 flex-1">
        <SupportThread ticketId={ticketId} api={supportApi} staffView={false} backTo="/support" onBack={() => setTicketId(null)} />
      </div>
    )
  }

  if (starting || (tickets.data && tickets.data.content.length === 0)) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <p className="text-sm text-slate-600">Nhắn ban quản trị CampusFlow. Bạn sẽ được báo khi có trả lời; có thể gửi thêm ảnh/video trong cuộc trò chuyện.</p>
        <TextArea label="Bạn cần hỗ trợ gì?" rows={5} maxLength={1800} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Mô tả vấn đề của bạn…" />
        <div className="flex justify-end gap-2">
          {tickets.data && tickets.data.content.length > 0 && (
            <Button variant="ghost" onClick={() => setStarting(false)}>
              Quay lại
            </Button>
          )}
          <Button loading={open.isPending} disabled={!message.trim()} onClick={() => open.mutate()}>
            Gửi
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
        {tickets.isPending ? (
          <Spinner />
        ) : (
          tickets.data?.content.map((ticket) => (
            <button key={ticket.id} onClick={() => setTicketId(ticket.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-mist">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{ticket.subject}</p>
                <p className="text-xs text-slate-500">#{ticket.id} · {timeAgo(ticket.lastMessageAt ?? ticket.createdAt)}</p>
              </div>
              {ticket.unreadCount > 0 && <span className="rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white">{ticket.unreadCount}</span>}
            </button>
          ))
        )}
      </div>
      <div className="border-t border-line p-2.5">
        <Button className="w-full" variant="secondary" onClick={() => setStarting(true)}>
          <Plus size={16} /> Cuộc trò chuyện mới
        </Button>
      </div>
    </div>
  )
}

/** Admins: the staff assistant, and who is waiting for an answer, from any page. */
export function AdminHelpBubble() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const status = useQuery({ queryKey: ['assistant', 'status'], queryFn: assistantApi.status, staleTime: Infinity })
  const aiOn = status.data?.enabled ?? false
  const [tab, setTab] = useState<'ai' | 'inbox' | null>(null)
  const activeTab = tab ?? (aiOn ? 'ai' : 'inbox')
  const openAssistant = useCallback(() => {
    setOpen(true)
    setTab('ai')
  }, [])
  const staffAssistant = useStaffAssistantState(aiOn, openAssistant)
  const inbox = useQuery({ queryKey: ['moderation', 'inbox'], queryFn: staffSupportApi.inbox, refetchInterval: 60_000 })
  const tickets = useQuery({
    queryKey: ['support', 'list', 'OPEN', 'admin-bubble'],
    queryFn: () => staffSupportApi.list('OPEN'),
    enabled: open && activeTab === 'inbox',
  })
  const waiting = [...(tickets.data?.content ?? [])].sort((a, b) => b.unreadCount - a.unreadCount)

  return (
    <BubbleShell open={open} onToggle={() => setOpen((value) => !value)} badge={inbox.data?.ticketsAwaitingReply} label="Trợ lý và tin nhắn hỗ trợ">
      {aiOn && (
        <header className="flex items-center gap-1 border-b border-line p-2">
          <TabButton active={activeTab === 'ai'} onClick={() => setTab('ai')}>
            <Sparkles size={15} /> Trợ lý AI
          </TabButton>
          <TabButton active={activeTab === 'inbox'} onClick={() => setTab('inbox')}>
            <Inbox size={15} /> Tin nhắn{inbox.data?.ticketsAwaitingReply ? ` (${inbox.data.ticketsAwaitingReply})` : ''}
          </TabButton>
        </header>
      )}
      {activeTab === 'ai' && aiOn ? (
        <StaffAssistantChat {...staffAssistant} />
      ) : (
        <>
          <div className="border-b border-line px-4 py-3">
            <p className="font-semibold">Tin nhắn hỗ trợ</p>
            <p className="text-xs text-slate-500">{inbox.data?.ticketsAwaitingReply ?? 0} cuộc trò chuyện đang chờ trả lời</p>
          </div>
          <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
            {tickets.isPending ? (
              <Spinner />
            ) : waiting.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">Không có cuộc trò chuyện nào đang mở.</p>
            ) : (
              waiting.map((ticket) => (
                <button
                  key={ticket.id}
                  onClick={() => {
                    setOpen(false)
                    navigate(`/admin/support/${ticket.id}`)
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-mist"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{ticket.subject}</p>
                    <p className="truncate text-xs text-slate-500">
                      {ticket.user.fullName} · {timeAgo(ticket.lastMessageAt ?? ticket.createdAt)}
                      {ticket.relatedDisputeId ? ` · khiếu nại #${ticket.relatedDisputeId}` : ''}
                    </p>
                  </div>
                  {ticket.unreadCount > 0 && <span className="rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white">{ticket.unreadCount}</span>}
                </button>
              ))
            )}
          </div>
          <div className="border-t border-line p-2.5">
            <Button
              className="w-full"
              variant="secondary"
              onClick={() => {
                setOpen(false)
                navigate('/admin/support')
              }}
            >
              Mở hộp thư hỗ trợ
            </Button>
          </div>
        </>
      )}
    </BubbleShell>
  )
}
