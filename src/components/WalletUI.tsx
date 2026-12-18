import { money } from '../hooks/useWalletAction'
import { states, type Entry, type Withdrawal } from '../api/wallet'
import '../wallet.css'

const date = (value: string) => new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
const actions: Record<string, string> = {
  CASE_SALE: 'Giải ngân sau phân xử', CASE_REFUND: 'Hoàn tiền sau phân xử',
  ESCROW_REFUND: 'Hoàn tiền giao dịch', ESCROW_SALE: 'Giải ngân bán hàng',
  ...states, DEMO: 'Nhận tiền mẫu', ADD_BANK: 'Thêm ngân hàng', EDIT_BANK: 'Sửa ngân hàng',
  DELETE_BANK: 'Xóa ngân hàng', DEFAULT_BANK: 'Chọn mặc định', PENDING: 'Giữ tiền rút',
}

export function Pager({ page, count, change }: { page: number; count: number; change: (n: number) => void }) {
  return <>
    {!count && <p className="wf-empty">Chưa có dữ liệu trong mục này.</p>}
    {(page > 0 || count > 20) && <div className="wf-tools justify-center">
      <button disabled={!page} onClick={() => change(page - 1)}>← Trước</button>
      Trang {page + 1}
      <button disabled={count <= 20} onClick={() => change(page + 1)}>Sau →</button>
    </div>}
  </>
}

export function Events({ rows, admin = false }: { rows: Entry[]; admin?: boolean }) {
  return rows.slice(0, 20).map(e => <article className="wf-row" key={e.id}>
    <div>
      <strong>{actions[e.action] ?? e.action} {e.withdrawalId && ' · WD' + e.withdrawalId}</strong>
      <p>{e.detail}</p>
      <small>{date(e.created)} {admin && ' · Ví #' + e.userId + (e.actorId ? ' · Thao tác bởi #' + e.actorId : ' · Hệ thống')}</small>
    </div>
    <div className="sm:text-right">
      {!!e.availableDelta && <strong>{e.availableDelta > 0 ? '+' : ''}{money(e.availableDelta)} khả dụng</strong>}
      {!!e.heldDelta && <p>{e.heldDelta > 0 ? '+' : ''}{money(e.heldDelta)} chờ rút</p>}
      <small>Sau cập nhật · {money(e.availableAfter)} khả dụng · {money(e.heldAfter)} chờ rút</small>
    </div>
  </article>)
}

export function OrderInfo({ order: o }: { order: Withdrawal }) {
  return <div>
    <strong>WD{o.id} · {money(o.amount)}</strong> <span className="wf-tag">{states[o.status]}</span>
    <p>{o.destination}</p>
    <small>{date(o.created)} {o.operatorId && ' · Admin #' + o.operatorId}</small>
    {o.note && <p>{o.note} {o.reference}</p>}
  </div>
}
