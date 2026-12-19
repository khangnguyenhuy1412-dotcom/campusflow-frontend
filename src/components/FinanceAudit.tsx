import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { escrowLabels } from '../api/escrow'
import { actions } from '../api/escrowCase'
import { auditApi, type AuditRow, type Filter } from '../api/financeAudit'
import { states } from '../api/wallet'
import { useAuth } from '../auth/useAuth'
import { money } from '../hooks/useWalletAction'
import { errorMessage } from '../lib/errors'
import { Badge, Button, ErrorBox, Modal, Skeleton } from './ui'
import { Pager } from './WalletUI'

const sources = { PAYMENT: 'Trung gian', WITHDRAWAL: 'Lệnh rút', WALLET: 'Ví' }
const checks: Record<string, string> = {
  MULTIPLE_ATTEMPTS: 'Nhiều khoản đã thu cho cùng giao dịch',
  NO_CREDIT: 'Đã đóng nhưng chưa ghi có', UNEXPECTED_CREDIT: 'Ghi có khi chưa được phân bổ',
  RECIPIENT: 'Sai ví nhận', AMOUNT: 'Sai số tiền', ENTRY: 'Sai loại bút toán',
  RECEIPT: 'Thiếu xác nhận thu tiền', CLOSED_HELD: 'Đơn đã hủy vẫn giữ tiền',
  HANDOVER: 'Thiếu thông tin bàn giao', STATE: 'Trạng thái thanh toán không khớp',
  CASE_STATE: 'Trạng thái hồ sơ không khớp', MISSING_STEP: 'Thiếu bút toán lệnh rút',
  PAYOUT_REF: 'Mã chi không khớp trạng thái', BALANCE: 'Sổ ví không khớp số dư hoặc lệnh rút',
  REVIEW: 'Chờ xử lý hồ sơ', STALE: 'Chờ xử lý quá 24 giờ', OVERDUE: 'Quá hạn tự động hơn 5 phút',
}
const names: Record<string, string> = {
  ...states, ...escrowLabels, ...actions,
  BALANCE: 'Đối chiếu số dư', CASE_SALE: 'Giải ngân sau phân xử', CASE_REFUND: 'Hoàn sau phân xử',
  ESCROW_SALE: 'Giải ngân cho người bán', ESCROW_REFUND: 'Hoàn cho người mua',
  ADD_BANK: 'Thêm ngân hàng', EDIT_BANK: 'Sửa ngân hàng', DELETE_BANK: 'Xóa ngân hàng',
  DEFAULT_BANK: 'Chọn ngân hàng', DEMO: 'Cấp số dư thử nghiệm', TAKE: 'Tiếp nhận hồ sơ',
  BUYER_REPLY: 'Người mua phản hồi', SELLER_REPLY: 'Người bán phản hồi', REMINDER: 'Nhắc bàn giao',
  BUYER_WAIVE: 'Người mua đồng ý miễn trả', SELLER_WAIVE: 'Người bán đồng ý miễn trả',
  ISSUE: 'Tạo mã trả hàng', CONFIRM: 'Xác nhận trả hàng', REFUSAL: 'Báo từ chối nhận hàng',
}
const paymentStatus: Record<string, string> = {
  PENDING: 'Chờ thanh toán', PAID: 'Đã thu', SETTLED: 'Đã tất toán', REFUNDED: 'Đã hoàn',
  EXPIRED: 'Hết hạn', FAILED: 'Thanh toán thất bại',
}
const date = (value: string) => new Date(value).toLocaleString('vi-VN')
const filters = [['ALL', 'Tất cả', 'total'], ['ALERT', 'Sai lệch', 'alerts'], ['FOLLOW_UP', 'Cần theo dõi', 'pending']] as const

function Flags({ row }: { row: AuditRow }) {
  return <div className="flex flex-wrap gap-2">
    {row.issue && <Badge tone="rose">{checks[row.issue] ?? row.issue}</Badge>}
    {row.followUp && <Badge tone="amber">{checks[row.followUp] ?? row.followUp}</Badge>}
    {!row.issue && !row.followUp && <Badge tone="emerald">Khớp sổ</Badge>}
  </div>
}

function AuditDetail({ row, close, find }: { row: AuditRow; close: () => void; find: (ref: string) => void }) {
  const { user } = useAuth()
  const [page, setPage] = useState(0)
  const events = useQuery({
    queryKey: ['sim-wallet', 'audit', user?.id, row.source, row.id, page],
    queryFn: () => auditApi.timeline(row, page),
  })
  const payment = row.source === 'PAYMENT'
  const wallet = row.source === 'WALLET'
  return (
    <Modal open title={sources[row.source] + ' · ' + row.ref} onClose={close} size="lg">
      <div className="wf space-y-4">
        <Flags row={row} />
        {payment && <p>Giao dịch #{row.exchangeId} · {paymentStatus[row.status] ?? row.status} · {names[row.state ?? ''] ?? row.state}</p>}
        <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
          <div>{wallet ? 'Tổng theo sổ' : 'Số tiền gốc'}<strong className="block text-lg">{money(row.amount)}</strong></div>
          <div>{wallet ? 'Khả dụng và chờ rút' : payment ? 'Đã ghi có' : 'Đã trừ khỏi khả dụng'}<strong className="block text-lg">{money(row.actual)}</strong></div>
          {row.bankRef && <p>Mã đối soát · {row.bankRef}</p>}
          {row.userId && !wallet && <button className="text-left underline" onClick={() => find('U-' + row.userId)}>Xem ví #{row.userId} →</button>}
        </div>
        {payment && ['FROZEN', 'REVIEW'].includes(row.state ?? '') &&
          <Link className="block underline" to={'/admin/disputes?case=' + row.exchangeId}>Mở hồ sơ phân xử</Link>}
        {wallet && <p className="text-xs">Ví gộp các khoản đã nhận. Một lệnh rút có thể dùng tiền từ nhiều giao dịch.</p>}
        <h3 className="font-semibold">Lịch sử · mới nhất trước</h3>
        {events.isError ? <ErrorBox message={errorMessage(events.error)} /> : !events.data ? <Skeleton className="h-32" /> : <>
          <ol className="ml-1 space-y-5 border-l border-slate-200 pl-5">
            {events.data.slice(0, 20).map((event, i) =>
              <li key={i} className="relative space-y-1 text-sm">
                <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-brand-700" />
                <div className="flex flex-wrap justify-between gap-2">
                  <strong>{names[event.action] ?? event.action}</strong>
                  <small>{date(event.at)} · {event.actor ? '#' + event.actor : 'Hệ thống'}</small>
                </div>
                {event.note && event.action !== 'CREATED' && <p>{event.note}</p>}
                {event.walletId != null && <div className="text-xs leading-5 text-slate-600">
                  <p>Ví #{event.walletId} · Thay đổi khả dụng {money(event.delta ?? 0)} · Chờ rút {money(event.heldDelta ?? 0)}</p>
                  <p>Sau bút toán · {money(event.availableAfter ?? 0)} khả dụng, {money(event.heldAfter ?? 0)} chờ rút</p>
                </div>}
                {wallet && event.withdrawalId && <button className="underline" onClick={() => find('W-' + event.withdrawalId)}>Xem lệnh WD{event.withdrawalId}</button>}
                {wallet && event.note && ['CASE_SALE', 'CASE_REFUND', 'ESCROW_REFUND', 'ESCROW_SALE'].includes(event.action) &&
                  <button className="underline" onClick={() => find(event.note!)}>Xem thanh toán</button>}
              </li>)}
          </ol>
          <Pager count={events.data.length} page={page} change={setPage} />
        </>}
      </div>
    </Modal>
  )
}

export function FinanceAudit({ initialSearch = '' }: { initialSearch?: string }) {
  const { user } = useAuth()
  const [search, setSearch] = useState(initialSearch)
  const [filter, setFilter] = useState<Filter>('ALL')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<AuditRow | null>(null)
  const report = useQuery({
    queryKey: ['sim-wallet', 'audit', user?.id, search, filter, page],
    queryFn: () => auditApi.report(search, filter, page),
    refetchInterval: selected ? false : 60000,
  })
  const data = report.data
  const find = (value: string) => {
    setSelected(null)
    setSearch(value.trim())
    setFilter('ALL')
    setPage(0)
  }
  const count = data ? data[filter === 'ALL' ? 'total' : filter === 'ALERT' ? 'alerts' : 'pending'] : 0
  return (
    <section aria-label="Đối soát tài chính" className="mt-5">
      <form key={search} className="wf-tools" onSubmit={e => {
        e.preventDefault()
        find(String(new FormData(e.currentTarget).get('ref')))
      }}>
        <input name="ref" aria-label="Mã tra cứu" maxLength={40} defaultValue={search} className="min-w-0 flex-1 basis-64"
          placeholder="Mã thanh toán, SIM-…, #giao dịch, WD… hoặc U-…" />
        <Button size="sm" type="submit"><Search size={15} />Tra cứu</Button>
        {search && <button type="button" onClick={() => find('')}>Xóa lọc</button>}
      </form>
      <div className="grid grid-cols-3 gap-2">
        {filters.map(([key, label, field]) => (
          <button key={key} aria-pressed={filter === key} onClick={() => { setFilter(key); setPage(0) }}
            className={'rounded-xl border p-3 text-left transition ' + (filter === key ? 'border-transparent bg-[#20352f] text-white' : 'border-line hover:bg-slate-50')}>
            <span className="text-xs">{label}</span>
            <strong className="block text-xl tabular-nums">{data?.[field] ?? '—'}</strong>
          </button>
        ))}
      </div>
      <p className="my-3 text-xs leading-5 text-slate-600">Chỉ đọc · Giao dịch, ví và lệnh rút được kiểm tra riêng. Danh sách cần theo dõi gồm hồ sơ chờ tra soát và các tác vụ quá hạn.</p>
      {report.isError ? <ErrorBox message={errorMessage(report.error)} /> : !data ? <Skeleton className="h-40" /> : <>
        {data.rows.map(row =>
          <button type="button" className="wf-row w-full text-left transition hover:bg-slate-50" key={row.source + row.id} onClick={() => setSelected(row)}>
            <div className="flex-1 basis-48">
              <small>{sources[row.source]} {row.exchangeId && ' · #' + row.exchangeId} · {names[row.state ?? row.status] ?? row.status}</small>
              <strong>{row.ref}</strong>
              {row.bankRef && <p>{row.bankRef}</p>}
              {row.updatedAt && <small>{date(row.updatedAt)}</small>}
            </div>
            <Flags row={row} />
            <strong className="flex items-center gap-2 tabular-nums">{money(row.amount)} <ArrowRight size={15} /></strong>
          </button>)}
        {data.rows.length === 0 && <p className="wf-empty">{filter === 'ALERT' ? 'Không phát hiện sai lệch trong phạm vi tra cứu.' : 'Không có kết quả trên trang này.'}</p>}
        {(count > 20 || page > 0) && <Pager page={page} count={Math.max(1, count - page * 20)} change={setPage} />}
      </>}
      {selected && !report.isError && <AuditDetail row={selected} close={() => setSelected(null)} find={find} />}
    </section>
  )
}
