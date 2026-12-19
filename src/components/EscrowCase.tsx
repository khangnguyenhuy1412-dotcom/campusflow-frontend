import { useEscrowCase } from '../hooks/useEscrowCase'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { actions, casesApi, choices, counters, stages, type CaseDetail, type CaseRow, type Choice } from '../api/escrowCase'
import { escrowLabels } from '../api/escrow'
import { useAuth } from '../auth/useAuth'
import { errorMessage } from '../lib/errors'
import { formatPrice } from '../lib/format'
import { isAdmin, DISPUTE_STATUS_LABELS } from '../lib/moderation'
import { Badge, Button, Card, ErrorBox, Field, Modal, Select, Skeleton, TextArea } from './ui'
import { EvidenceList } from './EvidenceList'
import { Pager } from './WalletUI'

const names: Record<string, string> = {
  ...escrowLabels, ...actions, TAKE: 'Đã tiếp nhận', REMINDER: 'Đã nhắc xác nhận sau 24 giờ',
  CREATED: 'Khởi tạo thanh toán', HELD: 'Đã đối soát tiền vào', DELIVERED: 'Người bán báo đã giao',
  WAITING: 'Người mua xác nhận bằng mã', FROZEN: 'Mở khiếu nại và khóa giải ngân',
  BUYER_REPLY: 'Người mua phản hồi', SELLER_REPLY: 'Người bán phản hồi',
  BUYER_WAIVE: 'Người mua đồng ý miễn trả hàng', SELLER_WAIVE: 'Người bán đồng ý miễn trả hàng',
  ISSUE: 'Người mua tạo mã trả hàng', CONFIRM: 'Người bán đã xác nhận nhận lại bằng mã',
  REFUSAL: 'Người mua báo bị từ chối trả hàng',
}

function useRefresh() {
  const client = useQueryClient()
  return () => {
    for (const key of ['escrow-case', 'moderation', 'payment', 'payments', 'exchanges', 'sim-wallet', 'dispute', 'evidence']) {
      void client.invalidateQueries({ queryKey: [key] })
    }
  }
}

function Timeline({ data }: { data: CaseDetail }) {
  const { row, events, dispute } = data
  const history = events.map(event => ({ ...event, label: names[event.action] ?? event.action }))
  if (dispute?.sellerRespondedAt) history.push({ action: 'RESPONSE', actor: null, at: dispute.sellerRespondedAt, note: dispute.sellerResponse, label: 'Người bán trả lời khiếu nại' })
  for (const file of data.evidence) history.push({ action: 'EVIDENCE', actor: null, at: file.createdAt, note: file.caption, label: (file.party === 'BUYER' ? 'Người mua' : 'Người bán') + ' tải bằng chứng' })
  history.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  return (
    <div className="space-y-3 text-sm">
      <div className="rounded-2xl bg-slate-900 p-4 text-white">
        <p className="text-xs text-slate-300">{row.origin === 'REVIEW' ? 'Kiểm tra bàn giao' : 'Khiếu nại trung gian'} · #{row.exchangeId} · {row.ref}</p>
        <div className="my-2 flex flex-wrap items-center justify-between gap-2">
          <strong className="text-2xl">{formatPrice(row.amount)}</strong>
          <span>{stages[row.stage]}</span>
        </div>
        <p>{escrowLabels[row.state]}{row.stage === 'DONE' && ' · ' + (row.state === 'RELEASED' ? row.seller : row.buyer)}</p>
        {row.claimedBy && <p className="mt-1 text-xs text-slate-300">Tiếp nhận bởi nhân viên #{row.claimedBy}</p>}
      </div>
      {row.stage.startsWith('ASK_') && <p className="rounded-xl bg-amber-50 p-3">Xem yêu cầu bên dưới. Sau khi tải lên bằng chứng, hãy gửi phản hồi để báo đã bổ sung.</p>}
      {row.stage === 'NEW' && <p>Đang chờ nhân viên tiếp nhận. Hai bên có thể tải thêm bằng chứng tại trang giao dịch.</p>}
      {row.stage !== 'DONE' && <p>Tiền vẫn được giữ trong hệ thống mô phỏng. Không tự giải ngân khi đang phân xử.</p>}
      <details open>
        <summary className="cursor-pointer font-semibold">Diễn biến xử lý</summary>
        <ol className="ml-2 mt-3 space-y-3 border-l border-slate-200 pl-4">
          {history.map((event, index) => (
            <li key={index} className="relative break-words">
              <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand-500" />
              <p className="text-xs text-slate-500">{new Date(event.at).toLocaleString('vi-VN')}{event.actor && ' · #' + event.actor}</p>
              <strong>{event.label}</strong>
              {event.note && event.action !== 'CREATED' && <p className="whitespace-pre-line text-slate-600">{event.note}</p>}
            </li>
          ))}
        </ol>
      </details>
    </div>
  )
}

export function PartyCase({ data, seller }: { data: CaseDetail; seller: boolean }) {
  const { row } = data
  const [text, setText] = useState('')
  const [code, setCode] = useState('')
  const [issued, setIssued] = useState('')
  const refresh = useRefresh()
  const client = useQueryClient()
  // A decision may arrive by polling while the exchange page is still open.
  useEffect(() => {
    if (row.stage !== 'DONE') return
    for (const key of [['exchanges', 'detail', row.exchangeId], ['payment', row.exchangeId], ['dispute', row.exchangeId], ['sim-wallet']]) {
      void client.invalidateQueries({ queryKey: key })
    }
  }, [client, row.stage, row.exchangeId])
  useEffect(() => {
    if (!issued) return
    const timer = window.setTimeout(() => setIssued(''), 600000)
    return () => window.clearTimeout(timer)
  }, [issued])
  const send = useMutation({
    mutationFn: (action: string) => casesApi.respond(row.exchangeId, action, action === 'CONFIRM' ? code : text.trim()),
    onSuccess: (result, action) => {
      if (result.code) setIssued(result.code)
      if (action === 'REPLY' || action === 'REFUSAL') setText('')
      setCode('')
      refresh()
      toast.success('Đã cập nhật hồ sơ')
    },
    onError: error => { toast.error(errorMessage(error)); refresh() },
  })
  const returning = ['RETURN', 'REFUSED'].includes(row.stage)
  const waived = seller ? row.sellerWaived : row.buyerWaived
  return (
    <Card className="space-y-4">
      <Timeline data={data} />
      {row.stage === 'DONE' && row.origin === 'REVIEW' && data.evidence.length > 0 && <details><summary>Bằng chứng giao nhận</summary><EvidenceList files={data.evidence} /></details>}
      {row.stage !== 'NEW' && row.stage !== 'DONE' && <>
        {returning && <section className="space-y-3 rounded-xl bg-amber-50 p-4 text-sm">
          <strong>Trả hàng để hoàn {formatPrice(row.amount)}</strong>
          {seller ? <>
            <p>Chỉ nhập mã khi đã nhận lại đúng món đồ. Xác nhận sẽ hoàn toàn bộ tiền cho người mua.</p>
            <Field id="return-code" autoComplete="off" label="Mã trả hàng" value={code} maxLength={8} onChange={e => setCode(e.target.value.toUpperCase())} />
            <Button disabled={send.isPending || code.length !== 8} onClick={() => window.confirm('Đã nhận lại hàng và xác nhận hoàn tiền cho người mua?') && send.mutate('CONFIRM')}>Đã nhận lại hàng</Button>
          </> : <>
            <p>Giao lại món đồ rồi đưa mã cho người bán. Mã có hiệu lực 10 phút, tối đa 5 lần nhập. Tạo lại sẽ thay mã cũ.</p>
            {issued && <p className="font-mono text-2xl tracking-widest">{issued}</p>}
            <Button disabled={send.isPending} onClick={() => send.mutate('ISSUE')}>Tạo mã trả hàng</Button>
            {row.stage === 'RETURN' && <p>Nếu người bán từ chối nhận, hãy tải bằng chứng mới ở mục Bằng chứng giao nhận rồi ghi lý do bên dưới.</p>}
          </>}
        </section>}
        <TextArea id="case-reply" label="Phản hồi gửi hai bên và ban quản trị (5–240 ký tự)" maxLength={240} rows={2} value={text} onChange={e => setText(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <Button disabled={send.isPending || text.trim().length < 5} onClick={() => send.mutate('REPLY')}>Gửi phản hồi</Button>
          {!seller && row.stage === 'RETURN' && <Button variant="secondary" disabled={send.isPending || text.trim().length < 5} onClick={() => send.mutate('REFUSAL')}>Báo người bán từ chối nhận</Button>}
        </div>
        {!waived && row.verdict !== 'RESOLVED_FOR_SELLER' && <Button variant="ghost" disabled={send.isPending}
          onClick={() => window.confirm('Đồng ý để người mua giữ hàng và được hoàn toàn bộ tiền? Không thể tự rút lại. Cần cả hai bên đồng ý và admin duyệt.') && send.mutate('WAIVE')}>
          Đồng ý hoàn tiền không cần trả hàng
        </Button>}
      </>}
    </Card>
  )
}

function StaffControls({ row }: { row: CaseRow }) {
  const { user } = useAuth()
  const [note, setNote] = useState('')
  const [selected, setSelected] = useState<Choice>('ASK_BUYER')
  const refresh = useRefresh()
  const update = useMutation({
    mutationFn: (action: string) => casesApi.review(row.exchangeId, action, note.trim(), row.amount),
    onSuccess: () => {
      setNote('')
      setSelected('ASK_BUYER')
      refresh()
      toast.success('Đã cập nhật hồ sơ trung gian')
    },
    onError: error => { toast.error(errorMessage(error)); refresh() },
  })
  if (row.stage === 'DONE') return null
  if (!user || [row.buyerId, row.sellerId].includes(user.id)) return <p>Hãy để nhân viên khác xử lý giao dịch của bạn.</p>
  if (row.stage === 'NEW') return <Button loading={update.isPending} onClick={() => update.mutate('TAKE')}>Tiếp nhận hồ sơ</Button>
  const returning = ['RETURN', 'REFUSED'].includes(row.stage)
  const options = choices(row, isAdmin(user.roles))
  const action = options.includes(selected) ? selected : options[0]
  const label = (value: Choice) => returning && value === 'PAY_SELLER'
    ? 'Hủy yêu cầu trả hàng và giải ngân cho người bán'
    : actions[value]
  const decision = !action.startsWith('ASK_') && !action.startsWith('PROPOSE_')
  const recipient = action === 'PAY_SELLER' ? row.seller : row.buyer
  const summary = label(action) + ' · ' + formatPrice(row.amount) + ' · ' + recipient
  const effect = action === 'REQUIRE_RETURN' ? 'Tiền tiếp tục được giữ đến khi xác nhận trả hàng.'
    : returning && action === 'PAY_SELLER' ? 'Mã trả hàng (nếu có) sẽ bị vô hiệu và tiền được cộng ngay vào ví mô phỏng người bán. Không thể duyệt lần hai.'
    : 'Số tiền sẽ được cộng ngay vào ví mô phỏng. Không thể duyệt lần hai.'
  return (
    <section className="space-y-3 border-t border-slate-200 pt-4 text-sm">
      <Select id="case-action" label="Hướng xử lý" value={action} onChange={e => setSelected(e.target.value as Choice)}>
        {options.map(value => <option key={value} value={value}>{label(value)}</option>)}
      </Select>
      <TextArea id="case-note" label={action.startsWith('PROPOSE_') ? 'Đề xuất nội bộ (5–240 ký tự)' : 'Lý do gửi hai bên (5–240 ký tự)'} rows={3} maxLength={240} value={note} onChange={e => setNote(e.target.value)} />
      {decision && <div className="rounded-lg bg-amber-50 p-3"><strong>{summary}</strong><p>{effect}</p></div>}
      <Button loading={update.isPending} disabled={note.trim().length < 5}
        onClick={() => { if (!decision || window.confirm(summary + '\n' + note.trim() + '\n' + effect)) update.mutate(action) }}>
        {decision ? 'Xác nhận quyết định' : 'Gửi'}
      </Button>
    </section>
  )
}

export function TeamCase({ data }: { data: CaseDetail }) {
  return <><Timeline data={data} /><StaffControls row={data.row} /></>
}

function CaseModal({ id, close, openDispute }: { id: number; close: () => void; openDispute: (id: number) => void }) {
  const query = useEscrowCase(id, true)
  const data = query.data
  return (
    <Modal open onClose={close} title={'Hồ sơ trung gian #' + id} size="lg">
      {query.isPending ? <Skeleton className="h-40" /> : query.isError ? <ErrorBox message={errorMessage(query.error)} /> : !data ?
        <p>Giao dịch không còn trong hàng chờ.</p> :
        <div className="space-y-4">
          <p className="font-semibold">{data.row.title}</p>
          <p className="text-sm">Người mua · {data.row.buyer} &nbsp; / &nbsp; Người bán · {data.row.seller}</p>
          {data.dispute && <section className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
            <Badge>{DISPUTE_STATUS_LABELS[data.dispute.status]}</Badge>
            <p>{data.dispute.description}</p>
            {data.dispute.resolutionNote && <p>{data.dispute.resolutionNote}</p>}
            <Button variant="secondary" size="sm" onClick={() => { close(); openDispute(data.dispute!.id) }}>Xem khiếu nại và hội thoại</Button>
          </section>}
          <EvidenceList files={data.evidence} />
          <TeamCase data={data} />
        </div>}
    </Modal>
  )
}

export function CaseQueue({ initial, openDispute }: { initial: number | null; openDispute: (id: number) => void }) {
  const [open, setOpen] = useState(initial)
  const [closed, setClosed] = useState(false)
  const [page, setPage] = useState(0)
  const list = useQuery({
    queryKey: ['moderation', 'cases', page, closed], queryFn: () => casesApi.list(page, closed),
    refetchInterval: 30000,
  })
  return (
    <Card className="mb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Hồ sơ trung gian</h2>
        <Button variant="secondary" size="sm" onClick={() => { setClosed(!closed); setPage(0) }}>{closed ? 'Quay lại hàng chờ' : 'Xem lịch sử'}</Button>
      </div>
      {list.isPending ? <Skeleton className="h-28" /> : list.isError ? <ErrorBox message={errorMessage(list.error)} /> : <>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {counters.map(([key, label]) => <div key={key} className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="break-words text-lg font-semibold">{key === 'frozen' ? formatPrice(list.data.totals[key]) : list.data.totals[key]}</dd>
          </div>)}
        </dl>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{closed ? 'Lịch sử phân xử' : 'Đang giữ tiền'}</p>
        {list.data.rows.length === 0 && <p className="text-sm text-slate-500">Không có hồ sơ trên trang này.</p>}
        <div className="divide-y divide-slate-100">
          {list.data.rows.slice(0, 20).map(row => <button key={row.paymentId} className="flex w-full flex-wrap items-center justify-between gap-2 py-3 text-left text-sm hover:bg-slate-50" onClick={() => setOpen(row.exchangeId)}>
            <span className="min-w-0 flex-1 basis-48"><strong className="block truncate">#{row.exchangeId} · {row.title}</strong>
              {row.origin === 'REVIEW' ? 'Kiểm tra giao hàng' : 'Khiếu nại'} · {row.buyer} / {row.seller}</span>
            <Badge tone={closed ? 'slate' : 'amber'}>{closed ? escrowLabels[row.state] : stages[row.stage]}</Badge>
            <strong>{formatPrice(row.amount)}</strong>
          </button>)}
        </div>
        <Pager page={page} count={list.data.rows.length} change={setPage} />
      </>}
      {open && <CaseModal key={open} id={open} close={() => setOpen(null)} openDispute={openDispute} />}
    </Card>
  )
}
