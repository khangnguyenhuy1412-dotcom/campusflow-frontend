import { useMutation } from '@tanstack/react-query'
import { Flag } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { reportsApi } from '../api/endpoints'
import type { ReportReason, ReportTargetType } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { REPORT_REASON_LABELS, REPORT_TARGET_LABELS } from '../lib/moderation'
import { Button, ErrorBox, Modal, TextArea } from './ui'

interface ReportButtonProps {
  targetType: ReportTargetType
  targetId: number
  /** "icon" for tight spots (comments), "text" next to other actions. */
  variant?: 'icon' | 'text'
  className?: string
}

/** Lets a verified student flag a listing, user, review or comment for the moderators. */
export function ReportButton({ targetType, targetId, variant = 'text', className }: ReportButtonProps) {
  const { status, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<ReportReason>('SCAM')
  const [details, setDetails] = useState('')

  const send = useMutation({
    mutationFn: () => reportsApi.create(targetType, targetId, reason, details.trim() || null),
    onSuccess: () => {
      toast.success('Đã gửi báo cáo. Đội kiểm duyệt sẽ xem xét sớm, cảm ơn bạn!')
      setOpen(false)
      setDetails('')
    },
  })

  function start() {
    if (status !== 'authenticated') return navigate('/login', { state: { from: location.pathname } })
    if (!user?.verified) return navigate('/verify-email')
    setOpen(true)
  }

  return (
    <>
      <button
        type="button"
        onClick={start}
        title="Báo cáo vi phạm"
        className={cn(
          'inline-flex items-center gap-1 text-slate-400 transition hover:text-rose-600',
          variant === 'text' ? 'text-xs font-medium' : 'rounded-lg p-1.5 hover:bg-rose-50',
          className,
        )}
      >
        <Flag size={variant === 'text' ? 13 : 16} />
        {variant === 'text' && 'Báo cáo'}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Báo cáo ${REPORT_TARGET_LABELS[targetType].toLowerCase()}`}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(Object.entries(REPORT_REASON_LABELS) as [ReportReason, string][]).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setReason(value)}
                className={cn(
                  'rounded-xl border-2 px-3 py-2.5 text-left text-sm font-medium transition',
                  reason === value ? 'border-rose-400 bg-rose-50 text-rose-700' : 'border-slate-200 text-slate-600 hover:border-slate-300',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <TextArea
            label="Mô tả thêm (không bắt buộc)"
            rows={3}
            maxLength={1000}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            placeholder="Chuyện gì đã xảy ra? Thông tin càng cụ thể, xử lý càng nhanh."
          />
          {send.isError && <ErrorBox message={errorMessage(send.error)} />}
          <p className="text-xs text-slate-500">Người bị báo cáo không biết ai đã báo cáo. Báo cáo sai sự thật nhiều lần có thể bị khóa tài khoản.</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Hủy
            </Button>
            <Button loading={send.isPending} onClick={() => send.mutate()} className="!bg-none bg-rose-600 shadow-rose-500/25">
              Gửi báo cáo
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
