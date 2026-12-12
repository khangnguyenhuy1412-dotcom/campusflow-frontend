import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import { useState } from 'react'
import { adminApi } from '../../api/endpoints'
import { Pagination } from '../../components/Pagination'
import { Avatar, Badge, EmptyState, ErrorBox, PageHeader, Skeleton } from '../../components/ui'
import { errorMessage } from '../../lib/errors'
import { formatDate, formatTime } from '../../lib/format'
import { AUDIT_ACTION_LABELS } from '../../lib/moderation'

/** Who did what: every moderation and admin action, newest first. */
export function AdminAuditPage() {
  const [page, setPage] = useState(0)
  const logs = useQuery({ queryKey: ['admin', 'audit', page], queryFn: () => adminApi.auditLogs(page), placeholderData: keepPreviousData })

  return (
    <div>
      <PageHeader title="Nhật ký quản trị" subtitle="Mọi thao tác kiểm duyệt và quản trị đều được ghi lại để minh bạch." />
      {logs.isPending ? (
        <Skeleton className="h-96" />
      ) : logs.isError ? (
        <ErrorBox message={errorMessage(logs.error)} />
      ) : logs.data.content.length === 0 ? (
        <EmptyState icon={<ScrollText size={26} />} title="Chưa có thao tác nào" />
      ) : (
        <>
          <ol className="relative space-y-3 border-l-2 border-slate-200 pl-6">
            {logs.data.content.map((log) => (
              <li key={log.id} className="relative">
                <span className="absolute -left-[31px] top-4 h-3 w-3 rounded-full bg-brand-500 ring-4 ring-slate-50" />
                <div className="rounded-2xl border border-slate-200/80 bg-surface p-4 shadow-sm">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    {log.actor && <Avatar name={log.actor.fullName} url={log.actor.avatarUrl} size={24} />}
                    <span className="font-medium">{log.actor?.fullName ?? 'Hệ thống'}</span>
                    <Badge tone="brand">{AUDIT_ACTION_LABELS[log.action] ?? log.action}</Badge>
                    <span className="text-slate-500">
                      {log.targetType} #{log.targetId}
                    </span>
                    <span className="ml-auto text-xs text-slate-400">
                      {formatDate(log.createdAt)} {formatTime(log.createdAt)}
                    </span>
                  </div>
                  {log.details && <p className="mt-2 text-sm text-slate-600">{log.details}</p>}
                </div>
              </li>
            ))}
          </ol>
          <Pagination page={logs.data.page} totalPages={logs.data.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  )
}
