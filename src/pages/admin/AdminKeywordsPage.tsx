import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, Flag, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { keywordsApi } from '../../api/endpoints'
import type { BannedKeyword, KeywordAction, ReportReason } from '../../api/types'
import { Badge, Button, Card, EmptyState, ErrorBox, PageHeader, Select, Skeleton } from '../../components/ui'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/errors'
import { REPORT_REASON_LABELS, USER_REPORT_REASONS } from '../../lib/moderation'

const ACTIONS: { value: KeywordAction; label: string; hint: string }[] = [
  { value: 'BLOCK', label: 'Chặn ngay', hint: 'Không cho đăng, báo cho người dùng biết từ bị cấm' },
  { value: 'FLAG', label: 'Gửi kiểm duyệt', hint: 'Vẫn cho đăng, tự tạo báo cáo để kiểm duyệt viên xem' },
]

/** /admin/keywords: the automatic filter applied to listings, wanted posts, comments and reviews. */
export function AdminKeywordsPage() {
  const queryClient = useQueryClient()
  const keywords = useQuery({ queryKey: ['admin', 'keywords'], queryFn: keywordsApi.list })
  const [phrase, setPhrase] = useState('')
  const [action, setAction] = useState<KeywordAction>('FLAG')
  const [reason, setReason] = useState<ReportReason>('SCAM')

  const add = useMutation({
    mutationFn: () => keywordsApi.add(phrase.trim(), action, reason),
    onSuccess: () => {
      toast.success('Đã thêm từ khóa, áp dụng ngay')
      setPhrase('')
      void queryClient.invalidateQueries({ queryKey: ['admin', 'keywords'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const remove = useMutation({
    mutationFn: (id: number) => keywordsApi.remove(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['admin', 'keywords'] }),
    onError: (error) => toast.error(errorMessage(error)),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (phrase.trim().length >= 2) add.mutate()
  }

  const blocked = keywords.data?.filter((keyword) => keyword.action === 'BLOCK') ?? []
  const flagged = keywords.data?.filter((keyword) => keyword.action === 'FLAG') ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Từ khóa cấm"
        subtitle="Áp dụng cho tin đăng, tin tìm đồ, bình luận và đánh giá. Cụm từ nhiều chữ khớp cả khi gõ không dấu (vd: “ma tuy”); từ đơn chỉ khớp khi có dấu để tránh chặn nhầm."
      />

      <Card className="p-5">
        <form onSubmit={submit} className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Từ hoặc cụm từ</span>
            <input
              value={phrase}
              onChange={(event) => setPhrase(event.target.value)}
              maxLength={100}
              placeholder="vd: chuyển khoản trước"
              className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10"
            />
          </label>
          <Select label="Xử lý" value={action} onChange={(event) => setAction(event.target.value as KeywordAction)}>
            {ACTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select label="Lý do báo cáo" value={reason} onChange={(event) => setReason(event.target.value as ReportReason)}>
            {USER_REPORT_REASONS.map((value) => [value, REPORT_REASON_LABELS[value]] as const).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Button type="submit" loading={add.isPending} disabled={phrase.trim().length < 2}>
            <Plus size={16} /> Thêm
          </Button>
        </form>
        <p className="mt-2 text-xs text-slate-500">{ACTIONS.find((option) => option.value === action)?.hint}</p>
      </Card>

      {keywords.isPending ? (
        <Skeleton className="h-48" />
      ) : keywords.isError ? (
        <ErrorBox message={errorMessage(keywords.error)} />
      ) : keywords.data.length === 0 ? (
        <EmptyState icon={<Ban size={26} />} title="Chưa có từ khóa nào" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <KeywordList title="Chặn ngay" icon={<Ban size={16} />} tone="text-rose-600" keywords={blocked} onRemove={(id) => remove.mutate(id)} />
          <KeywordList title="Gửi kiểm duyệt" icon={<Flag size={16} />} tone="text-amber-600" keywords={flagged} onRemove={(id) => remove.mutate(id)} />
        </div>
      )}
    </div>
  )
}

function KeywordList({ title, icon, tone, keywords, onRemove }: { title: string; icon: ReactNode; tone: string; keywords: BannedKeyword[]; onRemove: (id: number) => void }) {
  return (
    <Card className="p-5">
      <p className={cn('mb-3 flex items-center gap-2 font-semibold', tone)}>
        {icon} {title} <span className="text-sm font-normal text-slate-400">({keywords.length})</span>
      </p>
      {keywords.length === 0 ? (
        <p className="text-sm text-slate-400">Trống</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {keywords.map((keyword) => (
            <li key={keyword.id} className="flex items-center gap-1.5 rounded-full border border-line bg-surface py-1 pl-3 pr-1 text-sm">
              {keyword.phrase}
              <Badge className="!px-1.5 !py-0 text-[10px]">{REPORT_REASON_LABELS[keyword.reason]}</Badge>
              <button
                onClick={() => window.confirm(`Xóa “${keyword.phrase}” khỏi danh sách?`) && onRemove(keyword.id)}
                className="rounded-full p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label={`Xóa ${keyword.phrase}`}
              >
                <Trash2 size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
