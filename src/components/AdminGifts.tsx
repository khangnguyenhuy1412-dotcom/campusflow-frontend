import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { giftsApi, redemptionStates, type Gift, type GiftInput, type Redemption, type RedemptionStatus } from '../api/gifts'
import { errorMessage } from '../lib/errors'
import { Badge, Button, ErrorBox, Field, Modal, Skeleton, TextArea } from './ui'

const EMPTY: GiftInput = { name: '', description: '', cost: 100, stock: 10, perUserLimit: 1, minPartners: 3, enabled: true }

function GiftForm({ initial, busy, save }: { initial: GiftInput; busy: boolean; save: (input: GiftInput) => void }) {
  const [g, set] = useState(initial)
  const [unlimited, setUnlimited] = useState(initial.stock === null)
  const number = (value: string) => (value === '' ? 0 : Number(value))
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save({ ...g, stock: unlimited ? null : g.stock }) }}>
      <Field label="Tên quà" required maxLength={100} value={g.name} placeholder="Ví dụ: Voucher nhà sách 50.000đ"
        onChange={(e) => set({ ...g, name: e.target.value })} />
      <TextArea label="Mô tả (giá trị, cách nhận...)" rows={3} maxLength={500} value={g.description ?? ''}
        onChange={(e) => set({ ...g, description: e.target.value })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Giá (Campus Points)" type="number" required min={1} max={1000000} value={g.cost}
          onChange={(e) => set({ ...g, cost: number(e.target.value) })} />
        <Field label="Số lượng còn" type="number" required={!unlimited} disabled={unlimited} min={0} max={100000}
          value={unlimited ? '' : (g.stock ?? 0)} placeholder="Không giới hạn"
          onChange={(e) => set({ ...g, stock: number(e.target.value) })} />
        <Field label="Mỗi người tối đa (lần / 30 ngày)" type="number" required min={1} max={100} value={g.perUserLimit}
          onChange={(e) => set({ ...g, perUserLimit: number(e.target.value) })} />
        <Field label="Đã giao dịch với ít nhất (người)" type="number" required min={1} max={100} value={g.minPartners}
          hint="Số người khác nhau đã giao dịch xác nhận" onChange={(e) => set({ ...g, minPartners: number(e.target.value) })} />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-4" checked={unlimited} onChange={(e) => setUnlimited(e.target.checked)} /> Không giới hạn số lượng
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-4" checked={g.enabled} onChange={(e) => set({ ...g, enabled: e.target.checked })} /> Đang cho đổi
        </label>
      </div>
      <p className="rounded-xl bg-mist p-3 text-xs text-slate-600">
        Quà có giá trị càng lớn thì càng nên tăng số người đã giao dịch, để tránh hai tài khoản quen nhau cày điểm.
      </p>
      <div className="flex justify-end">
        <Button type="submit" loading={busy}>Lưu quà</Button>
      </div>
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
