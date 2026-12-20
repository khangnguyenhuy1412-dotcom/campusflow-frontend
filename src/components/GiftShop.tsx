import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Gift as GiftIcon, PackageCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { giftsApi, redemptionStates, type Gift } from '../api/gifts'
import { errorMessage } from '../lib/errors'
import { Badge, Button, EmptyState, ErrorBox, Modal, Skeleton, TextArea } from './ui'

const TONES = { PENDING: 'amber', PROCESSING: 'brand', DELIVERED: 'emerald', REJECTED: 'rose', CANCELLED: 'slate' } as const

/**
 * Gifts admins put in the store (vouchers, books, cash prizes...). Redeeming holds the points; an admin
 * then writes to the student in Hỗ trợ to arrange the hand-over.
 */
export function GiftShop({ balance }: { balance: number }) {
  const client = useQueryClient()
  const query = useQuery({ queryKey: ['rewards', 'gifts'], queryFn: giftsApi.mine })
  const [choice, setChoice] = useState<{ gift: Gift; key: string } | null>(null)
  const [note, setNote] = useState('')
  const change = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onSuccess: () => { setChoice(null); setNote('') },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => client.invalidateQueries({ queryKey: ['rewards'] }),
  })
  if (query.isPending) return <Skeleton className="h-56" />
  if (query.isError) return <ErrorBox message={errorMessage(query.error)} />
  const { gifts, partners, redemptions } = query.data

  function blocked(gift: Gift): string | null {
    if (gift.stock === 0) return 'Đã hết quà'
    if (partners < gift.minPartners) return `Cần giao dịch với ${gift.minPartners} người khác nhau (bạn có ${partners})`
    if (balance < gift.cost) return `Còn thiếu ${gift.cost - balance} điểm`
    return null
  }

  return (
    <div className="space-y-8">
      <div className="reward-grid">
        {gifts.map((gift) => {
          const reason = blocked(gift)
          return (
            <article key={gift.id}>
              <div className="flex size-14 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><GiftIcon size={26} /></div>
              <small>Quà tặng · {gift.stock === null ? 'Không giới hạn' : `Còn ${gift.stock}`} · Tối đa {gift.perUserLimit} lần/30 ngày</small>
              <h3>{gift.name}</h3>
              {gift.description && <p>{gift.description}</p>}
              {reason && <p className="text-amber-800">{reason}</p>}
              <div className="reward-actions">
                <Button disabled={!!reason || change.isPending} onClick={() => setChoice({ gift, key: crypto.randomUUID() })}>
                  Đổi với {gift.cost} điểm
                </Button>
              </div>
            </article>
          )
        })}
        {!gifts.length && <p>Ban quản trị chưa thêm quà tặng nào.</p>}
      </div>

      <section className="space-y-3">
        <h2>Yêu cầu đổi quà của bạn</h2>
        {redemptions.length ? redemptions.map((r) => (
          <div key={r.id} className="reward-row">
            <strong>{r.giftName}</strong>
            <span>{r.cost} điểm · {new Date(r.createdAt).toLocaleString('vi-VN')}</span>
            <Badge tone={TONES[r.status]}>{redemptionStates[r.status]}</Badge>
            {r.adminNote && <span>{r.adminNote}</span>}
            {r.ticketId && <Link className="underline" to={`/support/${r.ticketId}`}>Trao đổi với ban quản trị</Link>}
            {r.status === 'PENDING' && (
              <Button size="sm" variant="secondary" disabled={change.isPending} onClick={() => {
                if (window.confirm(`Hủy yêu cầu đổi "${r.giftName}"? ${r.cost} điểm sẽ được hoàn lại.`)) {
                  change.mutate(() => giftsApi.cancel(r.id))
                }
              }}>Hủy yêu cầu</Button>
            )}
          </div>
        )) : <EmptyState icon={<PackageCheck size={26} />} title="Chưa có yêu cầu nào" description="Quà bạn đổi sẽ hiện ở đây kèm trạng thái xử lý." />}
      </section>

      <Modal open={!!choice} onClose={() => !change.isPending && setChoice(null)} title={choice?.gift.name ?? ''}>
        {choice && (
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault()
            change.mutate(async () => {
              await giftsApi.redeem(choice.gift, choice.key, note.trim())
              toast.success('Đã gửi yêu cầu. Ban quản trị sẽ nhắn bạn trong mục Hỗ trợ.')
            })
          }}>
            {choice.gift.description && <p>{choice.gift.description}</p>}
            <p className="text-sm text-slate-600">
              {choice.gift.cost} điểm được giữ ngay. Ban quản trị sẽ duyệt rồi nhắn cho bạn trong mục Hỗ trợ để hẹn cách nhận quà.
              Bạn có thể hủy trước khi được duyệt; nếu bị từ chối, điểm được hoàn lại.
            </p>
            <TextArea label="Ghi chú cho ban quản trị (không bắt buộc)" rows={2} maxLength={300} value={note}
              placeholder="Ví dụ: thời gian rảnh để nhận quà" onChange={(e) => setNote(e.target.value)} />
            <Button type="submit" loading={change.isPending}>Xác nhận đổi {choice.gift.cost} điểm</Button>
          </form>
        )}
      </Modal>
    </div>
  )
}
