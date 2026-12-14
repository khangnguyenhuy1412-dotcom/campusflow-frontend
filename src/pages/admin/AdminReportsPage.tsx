import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLink, Flag, MessageSquareText, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { aiApi, disputesApi, moderationApi, staffSupportApi } from '../../api/endpoints'
import type { ModerationAction, ReportDetail, ReportStatus, UserSummary } from '../../api/types'
import { AiInsightCard } from '../../components/AiInsightCard'
import { EvidenceList } from '../../components/EvidenceList'
import { Pagination } from '../../components/Pagination'
import { StaffReviewPanel } from '../../components/StaffReviewPanel'
import { Avatar, Badge, Button, EmptyState, ErrorBox, Modal, PageHeader, Skeleton, Stars, Tabs, TextArea } from '../../components/ui'
import { useAiEnabled } from '../../lib/aiStatus'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/errors'
import { formatDate, timeAgo } from '../../lib/format'
import {
  ACTIONS_FOR_TARGET,
  MODERATION_ACTION_LABELS,
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_TARGET_LABELS,
} from '../../lib/moderation'

export function AdminReportsPage() {
  const [params, setParams] = useSearchParams()
  const status = (['OPEN', 'RESOLVED', 'DISMISSED'] as ReportStatus[]).find((value) => value === params.get('status')) ?? 'OPEN'
  const page = Number(params.get('page')) || 0
  const [selected, setSelected] = useState<ReportDetail | null>(null)
  const reports = useQuery({
    queryKey: ['moderation', 'reports', status, page],
    queryFn: () => moderationApi.reports(status, page),
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <PageHeader title="Báo cáo vi phạm" subtitle="Xem xét báo cáo của sinh viên và xử lý tin, đánh giá, bình luận hoặc tài khoản vi phạm." />
      <div className="mb-5">
        <Tabs<ReportStatus>
          value={status}
          onChange={(value) => setParams(value === 'OPEN' ? {} : { status: value })}
          tabs={(Object.entries(REPORT_STATUS_LABELS) as [ReportStatus, string][]).map(([value, label]) => ({ value, label }))}
        />
      </div>
      {reports.isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
      ) : reports.isError ? (
        <ErrorBox message={errorMessage(reports.error)} />
      ) : reports.data.content.length === 0 ? (
        <EmptyState icon={<Flag size={26} />} title={status === 'OPEN' ? 'Không còn báo cáo nào cần xử lý 🎉' : 'Chưa có báo cáo nào'} />
      ) : (
        <>
          <div className="space-y-3">
            {reports.data.content.map((report) => (
              <button
                key={report.id}
                onClick={() => setSelected(report)}
                className="flex w-full items-start gap-4 rounded-2xl border border-line bg-surface p-4 text-left shadow-sm transition hover:border-brand-200 hover:shadow-md"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <Flag size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="rose">{REPORT_REASON_LABELS[report.reason]}</Badge>
                    <Badge>{REPORT_TARGET_LABELS[report.targetType]}</Badge>
                    {report.automatic && <Badge tone="violet">Tự động</Badge>}
                    <span className="text-xs text-slate-400">
                      #{report.id} · {timeAgo(report.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-sm font-medium text-slate-800">{targetSummary(report)}</p>
                  <p className="truncate text-xs text-slate-500">
                    {report.reporter ? `Báo cáo bởi ${report.reporter.fullName}` : 'Hệ thống tự phát hiện'}
                    {report.details ? ` — “${report.details}”` : ''}
                  </p>
                </div>
                {report.action && <Badge tone="sky">{MODERATION_ACTION_LABELS[report.action]}</Badge>}
              </button>
            ))}
          </div>
          <Pagination
            page={reports.data.page}
            totalPages={reports.data.totalPages}
            onChange={(next) => {
              const nextParams = new URLSearchParams(params)
              if (next) nextParams.set('page', String(next))
              else nextParams.delete('page')
              setParams(nextParams)
            }}
          />
        </>
      )}
      {selected && <ReportModal key={selected.id} report={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

function targetSummary(report: ReportDetail): string {
  switch (report.targetType) {
    case 'ITEM':
      return `Tin: ${report.targetItemTitle ?? '(đã xóa)'}`
    case 'REVIEW':
      return `Đánh giá ${report.targetReviewRating ?? '?'}★: ${report.targetReviewComment ?? '(không có nội dung)'}`
    case 'COMMENT':
      return `Bình luận: ${report.targetCommentContent ?? '(đã xóa)'}`
    default:
      return `Người dùng: ${report.targetUser?.fullName ?? '(không rõ)'}`
  }
}

function ReportModal({ report, onClose }: { report: ReportDetail; onClose: () => void }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const aiOn = useAiEnabled()
  const actions = ACTIONS_FOR_TARGET[report.targetType]
  const [action, setAction] = useState<ModerationAction>(actions[0])
  const [note, setNote] = useState('')

  const done = (message: string) => {
    toast.success(message)
    void queryClient.invalidateQueries({ queryKey: ['moderation'] })
    onClose()
  }
  const resolve = useMutation({
    mutationFn: () => moderationApi.resolve(report.id, action, note.trim() || null),
    onSuccess: () => done('Đã xử lý báo cáo'),
    onError: (error) => toast.error(errorMessage(error)),
  })
  const dismiss = useMutation({
    mutationFn: () => moderationApi.dismiss(report.id, note.trim() || null),
    onSuccess: () => done('Đã bỏ qua báo cáo'),
    onError: (error) => toast.error(errorMessage(error)),
  })
  const restore = useMutation({
    mutationFn: () => {
      if (report.action === 'REMOVE_ITEM' && report.targetItemId) return moderationApi.restoreItem(report.targetItemId)
      if (report.action === 'HIDE_REVIEW' && report.targetReviewId) return moderationApi.restoreReview(report.targetReviewId)
      return moderationApi.restoreComment(report.targetCommentId!)
    },
    onSuccess: () => done('Đã khôi phục nội dung'),
    onError: (error) => toast.error(errorMessage(error)),
  })
  const contact = useMutation({
    mutationFn: (person: UserSummary) =>
      staffSupportApi.open(
        person.id,
        `Về báo cáo #${report.id}`,
        person.id === report.reporter?.id
          ? 'Chào bạn, đội kiểm duyệt đang xem báo cáo của bạn và cần thêm thông tin.'
          : 'Chào bạn, nội dung của bạn đang bị báo cáo. Bạn có thể giải thích thêm tại đây.',
        { reportId: report.id },
      ),
    onSuccess: (ticket) => {
      onClose()
      navigate(`/admin/support/${ticket.id}`)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const canRestore =
    report.status === 'RESOLVED' &&
    (report.action === 'REMOVE_ITEM' || report.action === 'HIDE_REVIEW' || report.action === 'HIDE_COMMENT')

  return (
    <Modal open onClose={onClose} title={`Báo cáo #${report.id}`} size="lg">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <Badge tone="rose">{REPORT_REASON_LABELS[report.reason]}</Badge>
          <Badge>{REPORT_TARGET_LABELS[report.targetType]}</Badge>
          <Badge tone={report.status === 'OPEN' ? 'amber' : 'slate'}>{REPORT_STATUS_LABELS[report.status]}</Badge>
          <span className="text-xs text-slate-400">{formatDate(report.createdAt)}</span>
        </div>

        <section className="rounded-2xl bg-mist p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Nội dung bị báo cáo</p>
          {report.targetType === 'ITEM' && report.targetItemId && (
            <Link to={`/items/${report.targetItemId}`} target="_blank" className="flex items-center gap-1.5 font-medium text-brand-700 hover:underline">
              {report.targetItemTitle} <ExternalLink size={14} />
            </Link>
          )}
          {report.targetType === 'REVIEW' && (
            <div className="space-y-1 text-sm">
              <Stars value={report.targetReviewRating ?? 0} size={14} />
              <p className="text-slate-700">{report.targetReviewComment ?? <i className="text-slate-400">Không có nội dung</i>}</p>
            </div>
          )}
          {report.targetType === 'COMMENT' && <p className="whitespace-pre-line text-sm text-slate-700">{report.targetCommentContent}</p>}
          {report.targetUser && (
            <div className="mt-3 flex items-center gap-2 text-sm">
              <Avatar name={report.targetUser.fullName} url={report.targetUser.avatarUrl} size={28} />
              <Link to={`/users/${report.targetUser.id}`} target="_blank" className="font-medium hover:underline">
                {report.targetUser.fullName}
              </Link>
              <span className="text-slate-400">· {report.targetUser.reviewCount} đánh giá</span>
            </div>
          )}
        </section>

        {aiOn && (
          <AiInsightCard
            title="AI phân loại báo cáo"
            description="AI đọc báo cáo và hồ sơ người bị báo cáo để gợi ý mức ưu tiên và bước xử lý tiếp theo."
            buttonLabel="Phân loại bằng AI"
            load={() => aiApi.reportTriage(report.id)}
          />
        )}

        {report.targetType === 'REVIEW' && report.targetReviewId && <StaffReviewPanel reviewId={report.targetReviewId} />}

        <ReportEvidence reportId={report.id} />

        <section>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Người báo cáo</p>
          <p className="text-sm">
            <span className="font-medium">{report.reporter ? report.reporter.fullName : 'Bộ lọc từ khóa tự động'}</span>
            {report.details && <span className="text-slate-600"> — “{report.details}”</span>}
          </p>
        </section>

        <div className="flex flex-wrap gap-2">
          {report.reporter && (
            <Button size="sm" variant="soft" loading={contact.isPending && contact.variables?.id === report.reporter.id} onClick={() => contact.mutate(report.reporter!)}>
              <MessageSquareText size={14} /> Nhắn người báo cáo
            </Button>
          )}
          {report.targetUser && (
            <Button size="sm" variant="soft" loading={contact.isPending && contact.variables?.id === report.targetUser.id} onClick={() => contact.mutate(report.targetUser!)}>
              <MessageSquareText size={14} /> Nhắn người bị báo cáo
            </Button>
          )}
        </div>

        {report.status === 'OPEN' ? (
          <section className="space-y-3 border-t border-line pt-5">
            <p className="text-sm font-medium">Hình thức xử lý</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {actions.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAction(value)}
                  className={cn(
                    'rounded-xl border-2 px-3 py-2.5 text-sm font-medium transition',
                    action === value
                      ? value === 'BAN_USER'
                        ? 'border-rose-400 bg-rose-50 text-rose-700'
                        : 'border-brand-400 bg-brand-50 text-brand-700'
                      : 'border-line text-slate-600 hover:border-slate-300',
                  )}
                >
                  {MODERATION_ACTION_LABELS[value]}
                </button>
              ))}
            </div>
            <TextArea
              rows={2}
              maxLength={1000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={action === 'BAN_USER' ? 'Lý do khóa (gửi cho người bị khóa qua email)' : 'Ghi chú cho người báo cáo (không bắt buộc)'}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" loading={dismiss.isPending} onClick={() => dismiss.mutate()}>
                Bỏ qua báo cáo
              </Button>
              <Button
                loading={resolve.isPending}
                disabled={action === 'BAN_USER' && !note.trim()}
                onClick={() => (action !== 'BAN_USER' || window.confirm('Khóa tài khoản này?')) && resolve.mutate()}
              >
                Xác nhận xử lý
              </Button>
            </div>
          </section>
        ) : (
          <section className="space-y-2 border-t border-line pt-5 text-sm">
            <p>
              <span className="text-slate-500">Kết quả: </span>
              <b>{report.action ? MODERATION_ACTION_LABELS[report.action] : REPORT_STATUS_LABELS[report.status]}</b>
            </p>
            {report.resolutionNote && <p className="text-slate-600">“{report.resolutionNote}”</p>}
            {report.handledBy && (
              <p className="text-xs text-slate-400">
                Bởi {report.handledBy.fullName} · {report.handledAt && timeAgo(report.handledAt)}
              </p>
            )}
            {canRestore && (
              <Button size="sm" variant="secondary" loading={restore.isPending} onClick={() => window.confirm('Khôi phục nội dung đã gỡ/ẩn?') && restore.mutate()}>
                <RotateCcw size={14} /> Khôi phục nội dung
              </Button>
            )}
          </section>
        )}
      </div>
    </Modal>
  )
}

function ReportEvidence({ reportId }: { reportId: number }) {
  const evidence = useQuery({ queryKey: ['moderation', 'report-evidence', reportId], queryFn: () => disputesApi.reportEvidence(reportId) })
  if (!evidence.data?.length) return null
  return (
    <section>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Bằng chứng người báo cáo gửi</p>
      <EvidenceList files={evidence.data} />
    </section>
  )
}
