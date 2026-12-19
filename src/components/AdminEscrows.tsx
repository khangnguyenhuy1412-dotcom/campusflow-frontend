import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { assetUrl } from '../api/client'
import { escrowApi, escrowLabels, type EscrowRow } from '../api/escrow'
import { useAuth } from '../auth/useAuth'
import { money } from '../hooks/useWalletAction'
import { errorMessage } from '../lib/errors'
import { Pager } from './WalletUI'
import { Button, ErrorBox, Modal, Skeleton } from './ui'

function Details({ row }: { row: EscrowRow }) {
  const receipt = row.receipt && assetUrl(row.receipt)
  return <div>
    <strong>{row.title} · {money(row.amount)}</strong> <span className="wf-tag">{escrowLabels[row.state]}</span>
    <p>#{row.exchangeId} · {row.buyer} → {row.seller}</p>
    <p>{row.ref} {row.reference && ' · ' + row.reference}</p>
    {row.reportedAt && <small>Báo chuyển khoản · {new Date(row.reportedAt).toLocaleString('vi-VN')}</small>}
    {row.deliveredAt && <small>Báo đã giao · {new Date(row.deliveredAt).toLocaleString('vi-VN')}</small>}
    {row.state === 'WAITING' && row.releaseAt && <small>Giải ngân từ · {new Date(row.releaseAt).toLocaleString('vi-VN')}</small>}
    {row.checkedBy && <small>Đối soát bởi admin #{row.checkedBy} · {row.note}</small>}
    {row.closedAt && <small>Đã đóng · {new Date(row.closedAt).toLocaleString('vi-VN')}</small>}
    {receipt && <a className="underline" target="_blank" rel="noreferrer" href={receipt}>Xem biên lai mẫu ↗</a>}
  </div>
}

export function AdminEscrows({ inspect }: { inspect: (ref: string) => void }) {
  const { user } = useAuth()
  const client = useQueryClient()
  const [page, setPage] = useState(0)
  const [state, filter] = useState('')
  const [dialog, open] = useState<{ row: EscrowRow; received: boolean } | null>(null)
  const query = useQuery({
    queryKey: ['sim-wallet', 'escrows', user?.id, state, page],
    queryFn: () => escrowApi.list(page, state), refetchInterval: 15000,
  })
  const action = useMutation({
    mutationFn: (input: { ref: string; received: boolean; reference: string; note: string }) =>
      escrowApi.check(input.ref, input.received, input.reference, input.note),
    onSuccess: () => { open(null); setPage(0); toast.success('Đã ghi nhận kết quả đối soát') },
    onError: error => toast.error(errorMessage(error)),
    onSettled: () => client.invalidateQueries({ queryKey: ['sim-wallet'] }),
  })
  return <>
    <div className="wf-tools">
      <select aria-label="Trạng thái trung gian" value={state} onChange={e => { filter(e.target.value); setPage(0) }}>
        <option value="">Tất cả lệnh đã báo</option>
        {Object.entries(escrowLabels).filter(([k]) => !['CREATED', 'EXPIRED'].includes(k)).map(([k,v]) =>
          <option key={k} value={k}>{v}</option>)}
      </select>
    </div>
    {query.isError ? <ErrorBox message={errorMessage(query.error)} /> : !query.data ? <Skeleton className="h-52" /> : <>
      {query.data.slice(0,20).map(row => <article key={row.paymentId} className="wf-row">
        <Details row={row} />
        <button className="text-sm underline underline-offset-4" onClick={() => inspect(row.ref)}>Đối soát giao dịch</button>
        {['REPORTED','CANCEL_REVIEW'].includes(row.state) && <div className="wf-tools">
          <button onClick={() => open({ row, received: true })}>Đã nhận đủ</button>
          <button onClick={() => open({ row, received: false })}>Chưa nhận tiền</button>
        </div>}
        {['FROZEN', 'REVIEW'].includes(row.state) && <Link className="font-medium text-brand-700 underline" to={'/admin/disputes?case=' + row.exchangeId}>Xem hồ sơ phân xử</Link>}
        {row.state === 'FROZEN' && <p>Đang khóa giải ngân do khiếu nại.</p>}
      </article>)}
      <Pager page={page} count={query.data.length} change={setPage} />
    </>}
    {dialog && <Modal open title="Đối soát tiền vào" onClose={() => !action.isPending && open(null)}>
      <form className="wf-form" onSubmit={e => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        action.mutate({ ref: dialog.row.ref, received: dialog.received, reference: String(f.get('reference') ?? ''), note: String(f.get('note') ?? '') })
      }}>
        <Details row={dialog.row} />
        {dialog.received ? <>
          <p>{dialog.row.state === 'CANCEL_REVIEW' ? 'Đơn đã hủy. Xác nhận sẽ hoàn tiền vào ví người mua.' : 'Chỉ xác nhận sau khi khớp số tiền và nội dung. Tiền sẽ được tạm giữ.'}</p>
          <label>Mã thu mô phỏng<input name="reference" required pattern="SIM-[A-Za-z0-9\-]{4,32}" placeholder="SIM-IN0001" /></label>
        </> : <p>Chỉ từ chối khi chắc chắn chưa nhận tiền. Nếu chưa rõ, đóng cửa sổ để tiếp tục đối soát.</p>}
        <label>{dialog.received ? 'Ghi chú (tùy chọn)' : 'Lý do từ chối'}<input name="note" required={!dialog.received} maxLength={240} /></label>
        <Button type="submit" loading={action.isPending}>{dialog.received ? 'Xác nhận nhận đủ ' + money(dialog.row.amount) : 'Từ chối lệnh'}</Button>
      </form>
    </Modal>}
  </>
}
