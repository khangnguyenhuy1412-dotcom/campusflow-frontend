import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { giftsApi, redemptionStates, type Gift, type GiftInput, type Redemption, type RedemptionStatus } from '../api/gifts'
import { errorMessage } from '../lib/errors'
import { Badge, Button, ErrorBox, Modal, Skeleton, TextArea } from './ui'

const EMPTY: GiftInput = { name: '', description: '', cost: 100, stock: 10, perUserLimit: 1, minPartners: 3, enabled: true }

function GiftForm({ initial, busy, save }: { initial: GiftInput; busy: boolean; save: (input: GiftInput) => void }) {
  const [g, set] = useState(initial)
  const [unlimited, setUnlimited] = useState(initial.stock === null)
  return (
    <form className="wf-form" onSubmit={(e) => { e.preventDefault(); save({ ...g, stock: unlimited ? null : g.stock }) }}>
      <label>Tên quà<input required maxLength={100} value={g.name} placeholder="Ví dụ: Voucher nhà sách 50.000đ" onChange={(e) => set({ ...g, name: e.target.value })} /></label>
      <label>Mô tả (cách nhận, giá trị...)<textarea maxLength={500} rows={2} value={g.description ?? ''} onChange={(e) => set({ ...g, description: e.target.value })} /></label>
      <label>Giá (Campus Points)<input required type="number" min={1} max={1000000} value={g.cost} onChange={(e) => set({ ...g, cost: Number(e.target.value) })} /></label>
      <label><input type="checkbox" checked={unlimited} onChange={(e) => setUnlimited(e.target.checked)} /> Không giới hạn số lượng</label>
      {!unlimited && <label>Số lượng còn<input required type="number" min={0} max={100000} value={g.stock ?? 0} onChange={(e) => set({ ...g, stock: Number(e.target.value) })} /></label>}
      <label>Mỗi người tối đa (lần / 30 ngày)<input required type="number" min={1} max={100} value={g.perUserLimit} onChange={(e) => set({ ...g, perUserLimit: Number(e.target.value) })} /></label>
      <label>Đã giao dịch với ít nhất (người khác nhau)<input required type="number" min={1} max={100} value={g.minPartners} onChange={(e) => set({ ...g, minPartners: Number(e.target.value) })} /></label>
      <label><input type="checkbox" checked={g.enabled} onChange={(e) => set({ ...g, enabled: e.target.checked })} /> Đang cho đổi</label>
      <p>Quà có giá trị càng lớn thì càng nên tăng số người đã giao dịch, để tránh hai tài khoản quen nhau cày điểm.</p>
      <Button type="submit" loading={busy}>Lưu quà</Button>
    </form>
  )
}

type Action = { redemption: Redemption; status: 'PROCESSING' | 'DELIVERED' | 'REJECTED' }
const LABELS = { PROCESSING: 'Duyệt và liên hệ', DELIVERED: 'Đã trao quà', REJECTED: 'Từ chối' }

/** Admin: the gifts in the store and the redemption requests waiting for someone to hand them over. */
export function AdminGifts() {
  const client = useQueryClient()
  const [filter, setFilter] = useState<RedemptionStatus | ''>('')
  const [editing, setEditing] = useState<Gift | 'new' | null>(null)
  const [action, setAction] = useState<Action | null>(null)
  const [note, setNote] = useState('')
  const query = useQuery({ queryKey: ['rewards', 'admin-gifts', filter], queryFn: () => giftsApi.admin(filter || undefined) })
  const change = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onSuccess: () => { toast.success('Đã cập nhật'); setEditing(null); setAction(null); setNote('') },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => client.invalidateQueries({ queryKey: ['rewards'] }),
  })
  if (query.isPending) return <Skeleton className="h-56" />
  if (query.isError) return <ErrorBox message={errorMessage(query.error)} />
  const { gifts, redemptions, waiting } = query.data

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>Quà do quản trị viên tự trao (voucher, sách, tiền thưởng...). Sinh viên đổi bằng Campus Points, bạn duyệt rồi nhắn cho họ trong mục Hỗ trợ.</p>
        <Button onClick={() => setEditing('new')}>Thêm quà</Button>
      </div>
      {gifts.map((g) => (
        <div className="reward-row" key={g.id}>
          <strong>{g.name}</strong>
          <span>{g.cost} điểm · {g.stock === null ? 'Không giới hạn' : `Còn ${g.stock}`} · {g.perUserLimit} lần/30 ngày · ≥ {g.minPartners} người</span>
          <Badge tone={g.enabled ? 'emerald' : 'slate'}>{g.enabled ? 'Đang cho đổi' : 'Tạm ngừng'}</Badge>
          <Button size="sm" variant="secondary" onClick={() => setEditing(g)}>Sửa</Button>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <h2>Yêu cầu đổi quà {waiting > 0 && <Badge tone="amber">{waiting} chờ duyệt</Badge>}</h2>
        <select aria-label="Trạng thái" className="reward-select" value={filter} onChange={(e) => setFilter(e.target.value as RedemptionStatus | '')}>
          <option value="">Mọi trạng thái (đang mở trước)</option>
          {Object.entries(redemptionStates).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {redemptions.map((r) => (
        <div className="reward-row" key={r.id}>
          <strong><Link className="underline" to={`/users/${r.userId}`}>{r.userName}</Link> · {r.giftName}</strong>
          <span>{r.cost} điểm · {new Date(r.createdAt).toLocaleString('vi-VN')} · {r.userEmail}{r.userPhone && ' · ' + r.userPhone}</span>
          <Badge tone={r.status === 'PENDING' ? 'amber' : r.status === 'DELIVERED' ? 'emerald' : r.status === 'PROCESSING' ? 'brand' : 'slate'}>{redemptionStates[r.status]}</Badge>
          {r.userNote && <span>Ghi chú: {r.userNote}</span>}
          {r.adminNote && <span>Admin: {r.adminNote}</span>}
          {r.ticketId && <Link className="underline" to={`/admin/support/${r.ticketId}`}>Mở trò chuyện</Link>}
          {r.status === 'PENDING' && <Button size="sm" onClick={() => setAction({ redemption: r, status: 'PROCESSING' })}>{LABELS.PROCESSING}</Button>}
          {r.status === 'PROCESSING' && <Button size="sm" onClick={() => setAction({ redemption: r, status: 'DELIVERED' })}>{LABELS.DELIVERED}</Button>}
          {(r.status === 'PENDING' || r.status === 'PROCESSING') && (
            <Button size="sm" variant="secondary" onClick={() => setAction({ redemption: r, status: 'REJECTED' })}>{LABELS.REJECTED}</Button>
          )}
        </div>
      ))}
      {!redemptions.length && <p>Chưa có yêu cầu nào.</p>}

      <Modal open={!!editing} onClose={() => !change.isPending && setEditing(null)} title={editing === 'new' ? 'Thêm quà' : 'Sửa quà'}>
        {editing && (
          <GiftForm initial={editing === 'new' ? EMPTY : editing} busy={change.isPending}
            save={(input) => change.mutate(() => editing === 'new' ? giftsApi.create(input) : giftsApi.update(editing.id, input))} />
        )}
      </Modal>
      <Modal open={!!action} onClose={() => !change.isPending && setAction(null)} title={action ? LABELS[action.status] : ''}>
        {action && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); change.mutate(() => giftsApi.decide(action.redemption.id, action.status, note.trim())) }}>
            <p><b>{action.redemption.userName}</b> đổi <b>{action.redemption.giftName}</b> ({action.redemption.cost} điểm).</p>
            <p className="text-sm text-slate-600">
              {action.status === 'PROCESSING'
                ? 'Hệ thống mở một cuộc trò chuyện Hỗ trợ với sinh viên để hẹn cách nhận quà. Sau khi duyệt, sinh viên không hủy được nữa.'
                : action.status === 'DELIVERED' ? 'Chỉ xác nhận khi sinh viên đã nhận được quà.' : 'Điểm và số lượng quà sẽ được hoàn lại.'}
            </p>
            <TextArea label={action.status === 'REJECTED' ? 'Lý do (gửi cho sinh viên)' : 'Lời nhắn (không bắt buộc)'} rows={2} maxLength={300}
              required={action.status === 'REJECTED'} value={note} onChange={(e) => setNote(e.target.value)} />
            <Button type="submit" loading={change.isPending}>{LABELS[action.status]}</Button>
          </form>
        )}
      </Modal>
    </div>
  )
}
