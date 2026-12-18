import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Copy, Landmark, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { disputesApi } from '../api/endpoints'
import { escrowApi, escrowLabels } from '../api/escrow'
import type { EscrowInfo, Payment } from '../api/types'
import { formatPrice } from '../lib/format'
import { errorMessage } from '../lib/errors'
import { Button, ErrorBox, Skeleton } from './ui'
import '../escrow.css'

function CopyValue({ label, value }: { label: string; value: string }) {
  return <div className="esc-line">
    <span>{label}</span>
    <button className="inline-flex items-center gap-2" aria-label={'Sao chép ' + label} onClick={async () => {
      try { await navigator.clipboard.writeText(value); toast.success('Đã sao chép') }
      catch { toast.error('Hãy chọn và sao chép thủ công.') }
    }}>{value} <Copy size={14} /></button>
  </div>
}

export function EscrowCheckout({ payment: p, info, seconds }: { payment: Payment; info: EscrowInfo; seconds: number | null }) {
  const client = useQueryClient()
  const [file, setFile] = useState<File>()
  const [receipt, setReceipt] = useState<number>()
  const expired = info.state === 'CREATED' && (seconds === 0 || p.status === 'EXPIRED')
  const canReport = p.payer && info.state === 'CREATED' && p.status === 'PENDING' && !expired
  const qr = useQuery({ queryKey: ['escrow-qr', p.txnRef], queryFn: () => escrowApi.qr(p.txnRef), enabled: canReport })
  const report = useMutation({
    mutationFn: async () => {
      let id = receipt
      if (file && !id) {
        id = (await disputesApi.addEvidence(p.exchangeRequestId, file, 'Biên lai mô phỏng ' + p.txnRef)).id
        setReceipt(id)
      }
      await escrowApi.report(p.txnRef, id)
    },
    onSuccess: () => toast.success('Đã gửi báo chuyển khoản cho quản trị viên'),
    onSettled: async () => {
      await Promise.all([['payments'], ['payment', p.exchangeRequestId], ['evidence', p.exchangeRequestId]]
        .map(queryKey => client.invalidateQueries({ queryKey })))
    },
  })
  return <section className="esc-checkout">
    <Link className="inline-flex items-center gap-2" to={'/exchanges/' + p.exchangeRequestId}><ArrowLeft size={16} /> Về giao dịch</Link>
    <div className="esc-paper">
      <header>
        <span className="flex items-center gap-2"><Landmark size={17} /> TRUNG GIAN · MÔ PHỎNG</span>
        <h1>{expired ? escrowLabels.EXPIRED : escrowLabels[info.state]}</h1>
        <p>{p.itemTitle} · {p.payeeName}</p>
        <strong>{formatPrice(p.amount)}</strong>
        <p>Phí 0 ₫ · Không chuyển tiền thật</p>
      </header>
      {canReport && seconds !== null && <div className="esc-qr">
        <div>
          {qr.data ? <img width="208" height="208" src={qr.data.image} alt="Mã QR mô phỏng, không dùng với ngân hàng" /> :
            qr.isError ? <button onClick={() => qr.refetch()}>Tải lại QR</button> : <Skeleton className="size-48" />}
          <p>QR thử nghiệm · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</p>
        </div>
        <div className="min-w-0 space-y-4">
          <CopyValue label="Tài khoản mẫu" value="SIM-CAMPUSFLOW" />
          <CopyValue label="Số tiền (VNĐ)" value={String(p.amount)} />
          <CopyValue label="Nội dung" value={p.txnRef} />
          <label className="block text-sm">Ảnh biên lai mẫu (tùy chọn)
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={report.isPending}
              className="mt-2 block w-full text-xs file:mr-3 file:bg-mist file:p-2"
              onChange={e => { setFile(e.target.files?.[0]); setReceipt(undefined) }} />
          </label>
          <p className="text-xs">Ảnh sẽ lưu vào bằng chứng giao dịch mà hai bên và quản trị viên có thể xem. Chỉ dùng dữ liệu giả.</p>
          <Button className="w-full" loading={report.isPending} onClick={() => report.mutate()}>Tôi đã chuyển khoản</Button>
          {report.isError && <ErrorBox message={errorMessage(report.error)} />}
        </div>
      </div>}
      {!canReport && <div className="space-y-3 p-6">
        <p>Mã thanh toán · {p.txnRef}</p>
        {info.reportedAt && <p>Đã báo lúc {new Date(info.reportedAt).toLocaleString('vi-VN')}</p>}
        {info.releaseAt && info.state === 'WAITING' && <p>Dự kiến giải ngân từ {new Date(info.releaseAt).toLocaleString('vi-VN')}</p>}
        {info.note && <p>Ghi chú · {info.note}</p>}
        {expired && <p>Về giao dịch để tạo phiên mới.</p>}
        {info.state === 'REPORTED' && <p>Chờ admin xác nhận tiền vào. Không gửi lại hoặc giao hàng trước khi được xác nhận.</p>}
        {info.state === 'CANCEL_REVIEW' && <p>Đơn đã hủy. Nếu xác nhận được tiền vào, hệ thống sẽ hoàn vào ví người mua.</p>}
      </div>}
      <footer><ShieldCheck size={20} className="shrink-0" />Sau khi người mua xác nhận bằng mã, tiền sẽ được giữ 72 giờ để tiếp nhận khiếu nại.</footer>
    </div>
  </section>
}
