import { Link } from 'react-router'
import { money } from '../hooks/useWalletAction'
import { states, type Entry, type Withdrawal } from '../api/wallet'
import { RISK_LABELS } from '../lib/wallet'
import '../wallet.css'

const date = (value: string) => new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
const actions: Record<string, string> = {
  SALE: 'Tiền bán hàng', REFUND: 'Tiền hoàn từ giao dịch',
  WITHDRAW_REQUESTED: 'Giữ tiền chờ rút', WITHDRAW_PROCESSING: 'Admin đang chuyển khoản',
  WITHDRAW_COMPLETED: 'Đã chuyển về ngân hàng', WITHDRAW_REJECTED: 'Lệnh rút bị từ chối · trả lại ví',
  WITHDRAW_CANCELLED: 'Đã hủy lệnh rút · trả lại ví', WITHDRAW_FAILED: 'Chuyển thất bại · trả lại ví',
  WITHDRAW_REVIEW_REQUIRED: 'Đang tra soát lệnh rút',
}

/** Previous/next for pages of 20 rows (the server sends at most one page). */
export function Pager({ page, count, change }: { page: number; count: number; change: (n: number) => void }) {
  return <>
    {!count && <p className="wf-empty">Chưa có dữ liệu trong mục này.</p>}
    {(page > 0 || count >= 20) && <div className="wf-tools justify-center">
      <button disabled={!page} onClick={() => change(page - 1)}>← Trước</button>
      Trang {page + 1}
      <button disabled={count < 20} onClick={() => change(page + 1)}>Sau →</button>
    </div>}
  </>
}

/** Wallet ledger: every change to the balance, newest first. */
export function Events({ rows }: { rows: Entry[] }) {
  return rows.map(e => <article className="wf-row" key={e.id}>
    <div>
      <strong>{actions[e.action] ?? e.action}{e.withdrawalId && ' · WD' + e.withdrawalId}</strong>
      {e.detail && <p>{e.detail}</p>}
      <small>{date(e.createdAt)}</small>
    </div>
    <div className="sm:text-right">
      {!!e.availableDelta && <strong>{e.availableDelta > 0 ? '+' : ''}{money(e.availableDelta)} khả dụng</strong>}
      {!!e.heldDelta && <p>{e.heldDelta > 0 ? '+' : ''}{money(e.heldDelta)} chờ rút</p>}
      <small>Sau cập nhật · {money(e.availableAfter)} khả dụng · {money(e.heldAfter)} chờ rút</small>
    </div>
  </article>)
}

export function OrderInfo({ order: o, admin = false }: { order: Withdrawal; admin?: boolean }) {
  return <div>
    <strong>WD{o.id} · {money(o.amount)}</strong> <span className="wf-tag">{states[o.status]}</span>
    {admin && <p><Link className="underline" to={`/users/${o.userId}`}>{o.name}</Link> · {o.email}</p>}
    <p>{o.destination}</p>
    <small>{date(o.createdAt)}{o.operatorId && ' · Admin #' + o.operatorId}</small>
    {(o.note || o.reference) && <p>{o.note}{o.reference && ' · Mã GD ' + o.reference}</p>}
    {admin && o.blockedReason && <p role="alert" className="text-rose-700">{o.blockedReason}</p>}
    {admin && !!o.riskFlags?.length && <p className="flex flex-wrap gap-1">{o.riskFlags.map(flag =>
      <span key={flag} className="wf-tag">{RISK_LABELS[flag] ?? flag}</span>)}</p>}
  </div>
}
