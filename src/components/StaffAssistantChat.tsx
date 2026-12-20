import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bot, Check, PenLine, RotateCcw, SendHorizontal, Sparkles, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { assistantApi, staffSupportApi } from '../api/endpoints'
import type { AssistantTurn, StaffAssistantContext, StaffMessageDraft } from '../api/types'
import { errorMessage } from '../lib/errors'
import { askStaffAssistant } from '../lib/staffAssistant'
import { AssistantText } from './AssistantText'
import { Button, Spinner } from './ui'

interface DraftState extends StaffMessageDraft {
  sent?: boolean
  dismissed?: boolean
}

interface ChatLine extends AssistantTurn {
  drafts?: DraftState[]
}

const STORAGE_KEY = 'cf-staff-assistant-chat'
const MAX_HISTORY = 19 // the server accepts 20 turns; an odd number keeps the history ending with the question
const MAX_TURN = 8000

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
    // storage unavailable: the conversation is simply not kept across reloads
  }
}

const GENERAL_SUGGESTIONS = ['Hôm nay còn gì chờ xử lý?', 'Vụ nào gấp nhất?', 'Kiểm tra uy tín của một người dùng']
const CASE_SUGGESTIONS = [
  'Tóm tắt vụ này giúp mình',
  'Hai bên có uy tín không?',
  'Soạn tin yêu cầu bổ sung bằng chứng cho hai bên',
  'Nên xử lý vụ này thế nào?',
]

/**
 * "Trợ lý quản trị": moderators ask about users and cases. Answers come from read-only lookups;
 * prepared messages appear as cards the moderator edits and sends themselves.
 */
export function StaffAssistantChat({
  context,
  contextLabel,
  pendingQuestion,
  onQuestionUsed,
  onClearContext,
}: {
  context: StaffAssistantContext | null
  contextLabel: string | null
  pendingQuestion: string | null
  onQuestionUsed: () => void
  onClearContext: () => void
}) {
  const [lines, setLines] = useState<ChatLine[]>(loadLines)
  const [draft, setDraft] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => saveLines(lines), [lines])
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  })

  const ask = useMutation({
    mutationFn: (history: ChatLine[]) => {
      let turns = history.slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content: content.slice(0, MAX_TURN) }))
      while (turns.length && turns[0].role !== 'user') turns = turns.slice(1)
      return assistantApi.staffChat(turns, context ?? {})
    },
    onSuccess: (answer) => setLines((current) => [...current, { role: 'assistant', content: answer.reply, drafts: answer.drafts }]),
    onError: (error) => {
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

  // A page asked about its case ("Hỏi trợ lý về vụ này"): ask once the context is in place
  useEffect(() => {
    if (pendingQuestion && !ask.isPending) {
      onQuestionUsed()
      send(pendingQuestion)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run when a new question arrives
  }, [pendingQuestion])

  function submit(event: FormEvent) {
    event.preventDefault()
    send(draft)
  }

  function updateDraft(lineIndex: number, draftIndex: number, change: Partial<DraftState>) {
    setLines((current) =>
      current.map((line, index) =>
        index === lineIndex && line.drafts
          ? { ...line, drafts: line.drafts.map((item, position) => (position === draftIndex ? { ...item, ...change } : item)) }
          : line,
      ),
    )
  }

  return (
    <>
      {contextLabel && (
        <div className="flex items-center gap-2 border-b border-line bg-brand-50 px-3 py-1.5 text-xs text-brand-800">
          <span className="min-w-0 flex-1 truncate">
            Đang xem: <b>{contextLabel}</b>
          </span>
          <button onClick={onClearContext} className="rounded-full p-0.5 hover:bg-brand-100" aria-label="Bỏ ngữ cảnh" title="Bỏ ngữ cảnh">
            <X size={14} />
          </button>
        </div>
      )}
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-mist/60 p-3">
        {lines.length === 0 && (
          <div className="space-y-3 rounded-2xl bg-surface p-3 text-sm text-slate-600 ring-1 ring-slate-100">
            <p className="flex items-center gap-2 font-semibold text-slate-800">
              <Bot size={18} className="text-brand-600" /> Trợ lý quản trị
            </p>
            <p>
              Mình tra cứu người dùng, giao dịch, khiếu nại và hội thoại; tóm tắt vụ việc, gợi ý cách xử lý và soạn sẵn tin nhắn. Mình
              không tự hoàn tiền, khóa hay gửi gì cả: bạn xem lại rồi tự làm.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(context ? CASE_SUGGESTIONS : GENERAL_SUGGESTIONS).map((suggestion) => (
                <button key={suggestion} onClick={() => send(suggestion)} className="rounded-full bg-brand-50 px-3 py-1.5 text-left text-xs font-medium text-brand-700 hover:bg-brand-100">
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
        {lines.map((line, lineIndex) =>
          line.role === 'user' ? (
            <div key={lineIndex} className="flex justify-end">
              <p className="max-w-[85%] whitespace-pre-line break-words rounded-2xl rounded-br-md bg-brand-gradient px-3.5 py-2 text-sm text-white">{line.content}</p>
            </div>
          ) : (
            <div key={lineIndex} className="space-y-2">
              <div className="max-w-[95%] whitespace-pre-line break-words rounded-2xl rounded-bl-md bg-surface px-3.5 py-2 text-sm text-slate-800 ring-1 ring-slate-100">
                <AssistantText text={line.content} />
              </div>
              {line.drafts?.map((item, draftIndex) =>
                item.dismissed ? null : (
                  <DraftCard key={draftIndex} draft={item} onChange={(change) => updateDraft(lineIndex, draftIndex, change)} />
                ),
              )}
            </div>
          ),
        )}
        {ask.isPending && (
          <p className="flex items-center gap-2 text-xs text-slate-400">
            <Spinner className="py-0" /> Trợ lý đang tra cứu…
          </p>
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
            placeholder="Hỏi về người dùng, giao dịch, khiếu nại…"
            aria-label="Câu hỏi cho trợ lý quản trị"
            className="max-h-28 min-h-10 flex-1 resize-none rounded-2xl border border-line bg-mist px-3.5 py-2 text-sm outline-none focus:border-brand-300 focus:bg-surface"
          />
          <button type="submit" disabled={!draft.trim() || ask.isPending} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white disabled:opacity-40" aria-label="Gửi">
            <SendHorizontal size={17} />
          </button>
        </div>
        <p className="px-1 text-xs leading-snug text-slate-400">AI có thể sai; luôn kiểm tra trước khi quyết định. Mỗi lần đọc tin nhắn giao dịch được ghi nhật ký.</p>
      </form>
    </>
  )
}

/** A message the assistant prepared: the moderator edits it and sends it, or drops it. */
function DraftCard({ draft, onChange }: { draft: DraftState; onChange: (change: Partial<DraftState>) => void }) {
  const queryClient = useQueryClient()
  const [text, setText] = useState(draft.text)
  const send = useMutation({
    mutationFn: async (): Promise<void> => {
      if (draft.ticketId !== null) await staffSupportApi.send(draft.ticketId, text.trim())
      else
        await staffSupportApi.open(draft.userId, draft.subject ?? 'Ban quản trị cần thêm thông tin', text.trim(), {
          disputeId: draft.disputeId ?? undefined,
        })
    },
    onSuccess: () => {
      onChange({ sent: true, text: text.trim() })
      toast.success(`Đã gửi cho ${draft.userName}`)
      void queryClient.invalidateQueries({ queryKey: ['support'] })
      void queryClient.invalidateQueries({ queryKey: ['moderation'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <div className="space-y-2 rounded-2xl border border-brand-200 bg-surface p-3 text-sm">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-800">
        <PenLine size={14} /> Tin nhắn nháp cho {draft.userName}
        <span className="font-normal text-slate-500">
          · {draft.ticketId !== null ? `hội thoại #${draft.ticketId}` : `hội thoại mới: ${draft.subject ?? ''}`}
        </span>
      </p>
      {draft.sent ? (
        <>
          <p className="whitespace-pre-line text-slate-700">{draft.text}</p>
          <p className="flex items-center gap-1 text-xs font-medium text-emerald-700">
            <Check size={14} /> Đã gửi
          </p>
        </>
      ) : (
        <>
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={5}
            maxLength={2000}
            aria-label={`Nội dung tin nhắn cho ${draft.userName}`}
            className="w-full resize-y rounded-xl border border-line bg-mist px-3 py-2 text-sm outline-none focus:border-brand-300 focus:bg-surface"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => onChange({ dismissed: true })}>
              Bỏ
            </Button>
            <Button size="sm" loading={send.isPending} disabled={!text.trim()} onClick={() => send.mutate()}>
              <SendHorizontal size={14} /> Gửi
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

/** "Hỏi trợ lý AI về vụ này": opens the staff assistant on this case with a first question. */
export function AskStaffAssistantButton({ context, label }: { context: StaffAssistantContext; label: string }) {
  const aiOn = useQuery({ queryKey: ['assistant', 'status'], queryFn: assistantApi.status, staleTime: Infinity }).data?.enabled ?? false
  if (!aiOn) return null
  return (
    <Button size="sm" variant="secondary" onClick={() => askStaffAssistant({ context, label, question: 'Tóm tắt vụ này giúp mình' })}>
      <Sparkles size={15} /> Hỏi trợ lý AI về vụ này
    </Button>
  )
}
