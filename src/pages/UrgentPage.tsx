import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock, HandHelping, Mail, MapPin, Phone, Zap } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { urgentApi } from '../api/endpoints'
import type { UrgentRequest } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { Avatar, Badge, Button, Card, EmptyState, ErrorBox, PageHeader, Select, Skeleton, TextArea } from '../components/ui'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { timeAgo } from '../lib/format'

const DURATIONS = [
  { minutes: 30, label: '30 phút' },
  { minutes: 60, label: '1 giờ' },
  { minutes: 120, label: '2 giờ' },
]

/** Re-renders every 30 s so countdowns stay current. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

function minutesLeft(request: UrgentRequest, now: number): number {
  return Math.max(0, Math.round((new Date(request.expiresAt).getTime() - now) / 60_000))
}

/** /urgent: "Cần gấp ở trường" - quick help between students of the same university. */
export function UrgentPage() {
  const { user } = useAuth()
  const board = useQuery({ queryKey: ['urgent', 'board'], queryFn: urgentApi.board, refetchInterval: 60_000 })
  const mine = useQuery({ queryKey: ['urgent', 'mine'], queryFn: urgentApi.mine })
  const now = useNow()

  if (user && !user.university) {
    return (
      <EmptyState
        icon={<Zap size={26} />}
        title="Chưa xác định được trường của bạn"
        description="Tính năng Cần gấp chỉ hoạt động trong một trường. Email của bạn chưa thuộc trường nào trong danh sách; liên hệ hỗ trợ để được thêm trường."
      />
    )
  }

  const others = (board.data ?? []).filter((request) => !request.mine)
  const myActive = (mine.data ?? []).filter((request) => request.status === 'OPEN' && !request.expired)
  const myClosed = (mine.data ?? []).filter((request) => request.status !== 'OPEN' || request.expired)

  return (
    <div className="urgent-page mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Cần gấp ở trường"
        subtitle="Cần mượn sạc, bút chì 2B, ô che mưa… ngay bây giờ? Đăng nhanh, sinh viên cùng trường đang online sẽ được báo ngay. Tin tự ẩn sau 30–120 phút."
      />
      <CreateForm />

      {myActive.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold">Yêu cầu của bạn</h2>
          {myActive.map((request) => (
            <MyRequest key={request.id} request={request} now={now} />
          ))}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-semibold">Bạn cùng trường đang cần</h2>
        {board.isPending ? (
          <Skeleton className="h-32" />
        ) : board.isError ? (
          <ErrorBox message={errorMessage(board.error)} />
        ) : others.length === 0 ? (
          <EmptyState icon={<HandHelping size={26} />} title="Hiện chưa ai cần gấp" description="Khi có người đăng, bạn sẽ thấy ở đây và nhận thông báo nếu đang mở app." />
        ) : (
          others.map((request) => <BoardRequest key={request.id} request={request} now={now} />)
        )}
      </section>

      {myClosed.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold text-slate-500">Đã đóng (24 giờ qua)</h2>
          {myClosed.map((request) => (
            <MyRequest key={request.id} request={request} now={now} />
          ))}
        </section>
      )}
    </div>
  )
}

function CreateForm() {
  const queryClient = useQueryClient()
  const spots = useQuery({ queryKey: ['urgent', 'spots'], queryFn: urgentApi.spots, staleTime: 10 * 60_000 })
  const [content, setContent] = useState('')
  const [spotId, setSpotId] = useState('')
  const [placeNote, setPlaceNote] = useState('')
  const [minutes, setMinutes] = useState(60)
  const create = useMutation({
    mutationFn: () => urgentApi.create({ content: content.trim(), spotId: spotId ? Number(spotId) : null, placeNote: placeNote.trim() || null, minutes }),
    onSuccess: () => {
      toast.success('Đã đăng. Bạn cùng trường đang online sẽ nhận được ngay.')
      setContent('')
      setPlaceNote('')
      void queryClient.invalidateQueries({ queryKey: ['urgent'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (content.trim().length >= 5) create.mutate()
  }

  return (
    <Card className="p-5">
      <form onSubmit={submit} className="space-y-3">
        <TextArea label="Bạn cần gì?" rows={2} maxLength={300} value={content} onChange={(event) => setContent(event.target.value)} placeholder="VD: Cần mượn sạc laptop Dell 65W ở thư viện, 15 phút thôi" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Ở đâu" value={spotId} onChange={(event) => setSpotId(event.target.value)}>
            <option value="">Không chọn điểm hẹn</option>
            {spots.data?.map((spot) => (
              <option key={spot.id} value={spot.id}>
                {spot.name}
              </option>
            ))}
          </Select>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Ghi chú vị trí</span>
            <input
              value={placeNote}
              onChange={(event) => setPlaceNote(event.target.value)}
              maxLength={150}
              placeholder="VD: phòng C302, bàn số 12"
              className="h-11 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10"
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5" role="radiogroup" aria-label="Thời hạn">
            {DURATIONS.map((option) => (
              <button
                key={option.minutes}
                type="button"
                role="radio"
                aria-checked={minutes === option.minutes}
                onClick={() => setMinutes(option.minutes)}
                className={cn('rounded-full px-3 py-1.5 text-sm font-medium transition', minutes === option.minutes ? 'bg-ink text-canvas' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}
              >
                {option.label}
              </button>
            ))}
          </div>
          <Button type="submit" loading={create.isPending} disabled={content.trim().length < 5}>
            <Zap size={16} /> Đăng cần gấp
          </Button>
        </div>
      </form>
    </Card>
  )
}

function Place({ request }: { request: UrgentRequest }) {
  if (!request.place && !request.placeNote) return null
  return (
    <p className="flex items-center gap-1 text-xs text-slate-500">
      <MapPin size={13} /> {[request.place, request.placeNote].filter(Boolean).join(' · ')}
    </p>
  )
}

function BoardRequest({ request, now }: { request: UrgentRequest; now: number }) {
  const queryClient = useQueryClient()
  const [message, setMessage] = useState('')
  // Only needed once someone answered: tells whether one of the answers is ours
  const detail = useQuery({ queryKey: ['urgent', 'detail', request.id], queryFn: () => urgentApi.get(request.id), enabled: request.responseCount > 0 })
  const respond = useMutation({
    mutationFn: () => urgentApi.respond(request.id, message.trim()),
    onSuccess: (updated) => {
      queryClient.setQueryData(['urgent', 'detail', request.id], updated)
      toast.success('Đã gửi. Người đăng sẽ chọn và liên hệ bạn.')
      setMessage('')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const offered = (detail.data?.responses.length ?? 0) > 0
  const left = minutesLeft(request, now)

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-start gap-3">
        <Avatar name={request.user.fullName} url={request.user.avatarUrl} size={40} />
        <div className="min-w-0 flex-1">
          <p className="text-sm">
            <Link to={`/users/${request.user.id}`} className="font-semibold hover:underline">
              {request.user.fullName}
            </Link>{' '}
            <span className="text-slate-400">· {timeAgo(request.createdAt)}</span>
          </p>
          <p className="mt-0.5 whitespace-pre-line text-slate-800">{request.content}</p>
          <Place request={request} />
        </div>
        <Badge tone={left <= 10 ? 'rose' : 'amber'}>
          <Clock size={12} /> còn {left} phút
        </Badge>
      </div>
      {offered ? (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Bạn đã đề nghị giúp. Chờ người đăng chọn nhé.</p>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (message.trim().length >= 2) respond.mutate()
          }}
          className="flex gap-2"
        >
          <input
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={300}
            placeholder="VD: Mình có, đang ở tầng 2 thư viện"
            aria-label="Lời nhắn giúp đỡ"
            className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-400"
          />
          <Button size="sm" type="submit" loading={respond.isPending} disabled={message.trim().length < 2}>
            <HandHelping size={15} /> Mình giúp được
          </Button>
        </form>
      )}
      {request.responseCount > 0 && <p className="text-xs text-slate-400">{request.responseCount} người đã đề nghị giúp</p>}
    </Card>
  )
}

function MyRequest({ request, now }: { request: UrgentRequest; now: number }) {
  const queryClient = useQueryClient()
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['urgent'] })
  const choose = useMutation({
    mutationFn: (responseId: number) => urgentApi.choose(request.id, responseId),
    onSuccess: () => {
      toast.success('Đã chọn người giúp. Thông tin liên hệ hiện bên dưới.')
      refresh()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const cancel = useMutation({ mutationFn: () => urgentApi.cancel(request.id), onSuccess: refresh, onError: (error) => toast.error(errorMessage(error)) })
  const open = request.status === 'OPEN' && !request.expired

  return (
    <Card className={cn('space-y-3 p-4', !open && 'opacity-80')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="whitespace-pre-line font-medium text-slate-800">{request.content}</p>
          <Place request={request} />
        </div>
        {open ? (
          <div className="flex items-center gap-2">
            <Badge tone="amber">
              <Clock size={12} /> còn {minutesLeft(request, now)} phút
            </Badge>
            <button onClick={() => cancel.mutate()} className="text-xs text-slate-500 hover:text-rose-600">
              Đóng
            </button>
          </div>
        ) : (
          <Badge>{request.status === 'RESOLVED' ? 'Đã có người giúp' : request.status === 'CANCELLED' ? 'Đã đóng' : 'Hết hạn'}</Badge>
        )}
      </div>

      {request.contact && (
        <div className="rounded-xl bg-emerald-50 p-3 text-sm">
          <p className="font-medium text-emerald-900">{request.contact.fullName} sẽ giúp bạn</p>
          <a href={`mailto:${request.contact.email}`} className="flex items-center gap-1.5 text-emerald-800 hover:underline">
            <Mail size={14} /> {request.contact.email}
          </a>
          {request.contact.phoneNumber && (
            <a href={`tel:${request.contact.phoneNumber}`} className="flex items-center gap-1.5 text-emerald-800 hover:underline">
              <Phone size={14} /> {request.contact.phoneNumber}
            </a>
          )}
        </div>
      )}

      {request.responses.length === 0 ? (
        open && <p className="text-sm text-slate-400">Chưa ai đề nghị giúp. Bạn sẽ nhận thông báo khi có người trả lời.</p>
      ) : (
        <ul className="space-y-2">
          {request.responses.map((response) => (
            <li key={response.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5">
              <Avatar name={response.user.fullName} url={response.user.avatarUrl} size={34} />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium">{response.user.fullName}</p>
                <p className="text-slate-600">{response.message}</p>
              </div>
              {open && (
                <Button size="sm" loading={choose.isPending && choose.variables === response.id} onClick={() => choose.mutate(response.id)}>
                  Chọn
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
