import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Loader2, MessageCircle, Package, SendHorizontal } from 'lucide-react'
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { assetUrl } from '../api/client'
import { chatApi, usersApi } from '../api/endpoints'
import type { ChatMessage, Conversation, Page } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { BlockButton } from '../components/BlockButton'
import { CounterpartSafetyBanner, MessageWarning } from '../components/ChatSafety'
import { AttachButton, AttachmentView, PendingAttachment } from '../components/MessageAttachment'
import { Avatar, Button, EmptyState, ErrorBox, Modal, Skeleton, Spinner } from '../components/ui'
import { onChatMessage } from '../realtime/events'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { formatTime, STATUS_LABELS, timeAgo } from '../lib/format'

export function ChatPage() {
  const id = Number(useParams().id) || null
  const conversations = useQuery({ queryKey: ['conversations'], queryFn: () => chatApi.list() })

  return (
    <div className="conversation-frame -mt-2 grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-lg border border-line bg-surface lg:grid-cols-[20rem_minmax(0,1fr)]">
      <aside className={cn('flex min-h-0 min-w-0 flex-col border-r border-line', id !== null && 'hidden lg:flex')}>
        <div className="border-b border-slate-100 px-5 py-4">
          <h1 className="text-lg text-ink">Tin nhắn</h1>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {conversations.isPending ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-16" />
              ))}
            </div>
          ) : conversations.isError ? (
            <div className="p-4">
              <ErrorBox message={errorMessage(conversations.error)} />
            </div>
          ) : conversations.data.content.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-500">Chưa có cuộc trò chuyện nào. Bấm “Nhắn tin” ở một tin đăng để bắt đầu.</p>
          ) : (
            conversations.data.content.map((conversation) => (
              <ConversationRow key={conversation.id} conversation={conversation} active={conversation.id === id} />
            ))
          )}
        </div>
      </aside>
      <section className={cn('flex min-h-0 flex-col', id === null && 'hidden lg:flex')}>
        {id ? (
          <Thread key={id} conversationId={id} />
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState icon={<MessageCircle size={26} />} title="Chọn một cuộc trò chuyện" description="Trao đổi về món đồ, hẹn giờ và địa điểm gặp ngay tại đây." />
          </div>
        )}
      </section>
    </div>
  )
}

function ConversationRow({ conversation, active }: { conversation: Conversation; active: boolean }) {
  return (
    <Link
      to={`/chat/${conversation.id}`}
      className={cn('flex items-center gap-3 border-b border-slate-50 px-4 py-3 transition', active ? 'bg-brand-50' : 'hover:bg-slate-50')}
    >
      <div className="relative">
        <Avatar name={conversation.counterpart.fullName} url={conversation.counterpart.avatarUrl} size={46} />
        {conversation.item?.thumbnailUrl && (
          <img src={assetUrl(conversation.item.thumbnailUrl) ?? undefined} alt="" className="absolute -bottom-1 -right-1 h-6 w-6 rounded-md object-cover ring-2 ring-white" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className={cn('truncate text-sm', conversation.unreadCount ? 'font-bold text-slate-900' : 'font-medium text-slate-800')}>{conversation.counterpart.fullName}</p>
          {conversation.lastMessageAt && <span className="shrink-0 text-xs text-slate-400">{timeAgo(conversation.lastMessageAt)}</span>}
        </div>
        <p className="truncate text-xs text-slate-400">{conversation.item?.title ?? 'Tin nhắn trực tiếp'}</p>
        <div className="flex items-center justify-between gap-2">
          <p className={cn('truncate text-sm', conversation.unreadCount ? 'font-medium text-slate-800' : 'text-slate-500')}>
            {conversation.lastMessagePreview ?? 'Bắt đầu trò chuyện'}
          </p>
          {conversation.unreadCount > 0 && (
            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 px-1.5 text-[10px] font-bold text-white">{conversation.unreadCount}</span>
          )}
        </div>
      </div>
    </Link>
  )
}

function Thread({ conversationId }: { conversationId: number }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const conversation = useQuery({ queryKey: ['conversation', conversationId], queryFn: () => chatApi.get(conversationId) })
  const history = useInfiniteQuery({
    queryKey: ['messages', conversationId],
    queryFn: ({ pageParam }) => chatApi.messages(conversationId, pageParam),
    initialPageParam: undefined as number | undefined,
    // Pages come newest-first; the oldest id of the last page loads the next older batch
    getNextPageParam: (last) => (last.length === 30 ? last[last.length - 1].id : undefined),
    staleTime: Infinity,
  })
  const [live, setLive] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)

  const markRead = useRef(() => {
    // Clear the badge right away; the refetch below confirms it with the server
    queryClient.setQueryData<Page<Conversation>>(['conversations'], (page) =>
      page && {
        ...page,
        content: page.content.map((item) => (item.id === conversationId ? { ...item, unreadCount: 0 } : item)),
      },
    )
    void chatApi.markRead(conversationId).then(() => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] })
      void queryClient.invalidateQueries({ queryKey: ['chat-unread'] })
    })
  })

  useEffect(() => {
    markRead.current()
    return onChatMessage((message) => {
      if (message.conversationId !== conversationId) return
      setLive((current) => (current.some((existing) => existing.id === message.id) ? current : [...current, message]))
      markRead.current()
    })
  }, [conversationId])

  const send = useMutation({
    mutationFn: ({ content, attachment }: { content: string; attachment: File | null }) =>
      attachment ? chatApi.sendAttachment(conversationId, attachment, content) : chatApi.send(conversationId, content),
    onSuccess: (message) => {
      setLive((current) => (current.some((existing) => existing.id === message.id) ? current : [...current, message]))
      void queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
    onError: (error, { content, attachment }) => {
      setDraft(content)
      setFile(attachment)
      toast.error(errorMessage(error))
    },
  })

  const older = history.data?.pages.flat().reverse() ?? []
  const seen = new Set(older.map((message) => message.id))
  const messages = [...older, ...live.filter((message) => !seen.has(message.id))]

  // Follow new messages only when the user is already at the bottom (not while reading history)
  function followBottom() {
    const box = scrollRef.current
    if (box && stickToBottom.current) box.scrollTop = box.scrollHeight
  }
  useLayoutEffect(followBottom, [messages.length])

  function submit(event?: FormEvent) {
    event?.preventDefault()
    const content = draft.trim()
    if ((!content && !file) || send.isPending) return
    stickToBottom.current = true
    setDraft('')
    setFile(null)
    send.mutate({ content, attachment: file })
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  const info = conversation.data

  return (
    <>
      <header className="chat-header flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-3">
        <Link to="/chat" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Quay lại">
          <ArrowLeft size={20} />
        </Link>
        {info ? (
          <>
            <Link to={`/users/${info.counterpart.id}`}>
              <Avatar name={info.counterpart.fullName} url={info.counterpart.avatarUrl} size={40} />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{info.counterpart.fullName}</p>
              <p className="truncate text-xs text-slate-500">{!info.item ? 'Tin nhắn trực tiếp' : info.buyer ? 'Bạn đang hỏi về món của họ' : 'Đang hỏi về món của bạn'}</p>
            </div>
            {info.item && (
              <Link to={`/items/${info.item.id}`} className="chat-item flex items-center gap-2 rounded-md bg-mist p-1.5 pr-3 transition hover:bg-brand-100">
                <span className="size-9 shrink-0 overflow-hidden rounded-md bg-slate-100 empty:hidden">
                  {info.item.thumbnailUrl && <img src={assetUrl(info.item.thumbnailUrl) ?? undefined} alt="" className="h-full w-full object-cover" />}
                </span>
                <span className="min-w-0 sm:max-w-40">
                  <span className="block truncate text-xs font-medium">{info.item.title}</span>
                  <span className="block text-xs text-slate-400">{STATUS_LABELS[info.item.status]}</span>
                </span>
              </Link>
            )}
            <BlockButton userId={info.counterpart.id} userName={info.counterpart.fullName} variant="icon" />
          </>
        ) : (
          <Skeleton className="h-10 w-48" />
        )}
      </header>
      <CounterpartSafetyBanner conversationId={conversationId} />

      <div
        ref={scrollRef}
        onScroll={(event) => {
          const box = event.currentTarget
          stickToBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80
        }}
        className="min-h-0 flex-1 space-y-1.5 overflow-y-auto bg-surface px-4 py-4"
      >
        {history.hasNextPage && (
          <div className="mb-2 text-center">
            <button onClick={() => history.fetchNextPage()} className="rounded-full bg-surface px-3 py-1 text-xs text-slate-500 shadow-sm hover:text-slate-800">
              {history.isFetchingNextPage ? 'Đang tải...' : 'Xem tin nhắn cũ hơn'}
            </button>
          </div>
        )}
        {history.isPending ? (
          <Spinner />
        ) : history.isError ? (
          <ErrorBox message={errorMessage(history.error)} />
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">Gửi lời chào để bắt đầu 👋</p>
        ) : (
          messages.map((message, index) => {
            const mine = message.senderId === user?.id
            const previous = messages[index - 1]
            const grouped = previous?.senderId === message.senderId
            return (
              <div key={message.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start', !grouped && 'pt-2')}>
                <div
                  className={cn(
                    'chat-message group max-w-[82%] whitespace-pre-line break-words text-sm',
                    message.attachmentUrl ? 'p-1.5' : 'px-3.5 py-2',
                    mine ? 'chat-mine bg-ink text-canvas' : 'bg-mist text-ink',
                  )}
                  title={new Date(message.createdAt).toLocaleString('vi-VN')}
                >
                  {message.attachmentUrl && message.attachmentType && <AttachmentView url={message.attachmentUrl} type={message.attachmentType} onLoad={followBottom} />}
                  {message.attachmentUrl ? message.content && <span className="block px-2 pt-1.5">{message.content}</span> : info && !info.item ? <MessageBody content={message.content} /> : message.content}
                  <span className={cn('ml-2 inline-block translate-y-0.5 text-[10px]', mine ? 'text-canvas/80' : 'text-slate-600')}>{formatTime(message.createdAt)}</span>
                </div>
                {/* Only the reader is warned; the sender knows what they wrote */}
                {!mine && <MessageWarning warnings={message.warnings ?? []} />}
              </div>
            )
          })
        )}
      </div>

      {file && <PendingAttachment file={file} onRemove={() => setFile(null)} />}
      <form onSubmit={submit} className="flex items-end gap-2 border-t border-slate-100 p-3">
        {info && !info.item && user && (
          <ShareListing me={user.id} other={info.counterpart.id} onPick={(text) => setDraft((draft) => draft ? draft + '\n' + text : text)} disabled={send.isPending || !!file || draft.length > 1700} />
        )}
        <AttachButton onPick={setFile} disabled={send.isPending} />
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          rows={info && !info.item && draft.includes('\n') ? 3 : 1}
          maxLength={2000}
          placeholder={file ? 'Chú thích (tùy chọn)' : 'Nhập tin nhắn...'}
          aria-label="Tin nhắn"
          className="max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-brand-300 focus:bg-surface focus:ring-4 focus:ring-brand-500/10"
        />
        <button
          type="submit"
          disabled={(!draft.trim() && !file) || send.isPending}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-white transition hover:bg-brand-500 disabled:opacity-40"
          aria-label="Gửi"
        >
          {send.isPending ? <Loader2 size={18} className="animate-spin" /> : <SendHorizontal size={18} />}
        </button>
      </form>
    </>
  )
}

/** Only an internal item path on its own line becomes a link. */
function MessageBody({ content }: { content: string }) {
  if (!content.includes('/items/')) return content
  return content.split('\n').map((line, index) => (
    <Fragment key={index}>
      {index > 0 && '\n'}
      {/^\/items\/[1-9]\d{0,18}$/.test(line) ? (
        <Link to={line} className="inline-flex items-center gap-1 underline underline-offset-4">
          <Package size={15} /> Xem tin đăng
        </Link>
      ) : line}
    </Fragment>
  ))
}

function ShareListing({ me, other, onPick, disabled }: { me: number; other: number; onPick: (text: string) => void; disabled: boolean }) {
  const [owner, setOwner] = useState<number | null>(null)
  const items = useInfiniteQuery({
    queryKey: ['user-items', owner],
    queryFn: ({ pageParam }) => usersApi.items(owner!, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => last.last ? undefined : last.page + 1,
    enabled: owner !== null,
  })
  return (
    <>
      <button type="button" aria-label="Chia sẻ tin đăng" title="Chia sẻ tin đăng" disabled={disabled}
        className="grid h-11 w-9 shrink-0 place-items-center text-slate-600 disabled:opacity-40" onClick={() => setOwner(other)}>
        <Package size={19} />
      </button>
      <Modal open={owner !== null} onClose={() => setOwner(null)} title="Chia sẻ tin đăng">
        <div className="mb-4 flex gap-2">
          <Button type="button" variant={owner === other ? 'primary' : 'secondary'} onClick={() => setOwner(other)}>Tin của họ</Button>
          <Button type="button" variant={owner === me ? 'primary' : 'secondary'} onClick={() => setOwner(me)}>Tin của tôi</Button>
        </div>
        <p className="mb-3 text-sm text-slate-600">Chọn tin để thêm vào lời nhắn. Bạn có thể chỉnh sửa trước khi gửi.</p>
        {items.isPending ? <Spinner /> : items.isError ? <ErrorBox message={errorMessage(items.error)} /> :
          items.data.pages[0].totalElements === 0 ? <p>Chưa có tin đang mở.</p> :
          items.data.pages.flatMap((page) => page.content).map((item) => (
            <button type="button" key={item.id} className="flex w-full items-center gap-3 border-t border-line py-3 text-left text-sm hover:text-brand-700"
              onClick={() => { onPick(item.title + '\n/items/' + item.id); setOwner(null) }}>
              <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-md bg-mist text-slate-500">
                <Package size={19} />
                {item.thumbnailUrl && <img src={assetUrl(item.thumbnailUrl) ?? undefined} alt="" className="absolute inset-0 size-full object-cover" onError={(e) => { e.currentTarget.hidden = true }} />}
              </span>
              {item.title}
            </button>
          ))}
        {items.hasNextPage && <Button type="button" variant="secondary" loading={items.isFetchingNextPage} onClick={() => items.fetchNextPage()}>Xem thêm</Button>}
      </Modal>
    </>
  )
}
