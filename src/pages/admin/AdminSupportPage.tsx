import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Headset } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { assistantApi, staffSupportApi } from '../../api/endpoints'
import { SupportThread } from '../../components/SupportThread'
import { EmptyState, ErrorBox, Skeleton, Tabs } from '../../components/ui'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/errors'
import { TicketRow } from '../SupportPage'

type Filter = 'OPEN' | 'CLOSED'

/** Staff inbox: every ticket, with the student's identity and every staff member's name visible. */
export function AdminSupportPage() {
  // AI reply drafts only when the server has an API key
  const aiOn = useQuery({ queryKey: ['assistant', 'status'], queryFn: assistantApi.status, staleTime: Infinity }).data?.enabled ?? false
  const id = Number(useParams().id) || null
  const [filter, setFilter] = useState<Filter>('OPEN')
  const tickets = useQuery({
    queryKey: ['support', 'list', 'staff', filter],
    queryFn: () => staffSupportApi.list(filter),
    placeholderData: keepPreviousData,
  })

  return (
    <div className="grid h-[calc(100dvh-14.5rem-env(safe-area-inset-bottom))] min-h-96 lg:h-[calc(100dvh-12rem)] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-lg border border-line bg-surface xl:grid-cols-[19rem_minmax(0,1fr)]">
      <aside className={cn('flex min-h-0 flex-col border-r border-slate-100', id !== null && 'hidden xl:flex')}>
        <div className="space-y-3 border-b border-slate-100 px-4 py-4">
          <h1 className="text-lg font-bold">Hộp thư hỗ trợ</h1>
          <Tabs<Filter>
            value={filter}
            onChange={setFilter}
            tabs={[
              { value: 'OPEN', label: 'Đang mở' },
              { value: 'CLOSED', label: 'Đã đóng' },
            ]}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {tickets.isPending ? (
            <div className="space-y-2 p-3">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : tickets.isError ? (
            <div className="p-4">
              <ErrorBox message={errorMessage(tickets.error)} />
            </div>
          ) : tickets.data.content.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-500">Không có yêu cầu nào.</p>
          ) : (
            tickets.data.content.map((ticket) => <TicketRow key={ticket.id} ticket={ticket} active={ticket.id === id} to={`/admin/support/${ticket.id}`} showUser />)
          )}
        </div>
      </aside>
      <section className={cn('flex min-h-0 flex-col', id === null && 'hidden xl:flex')}>
        {id ? (
          <SupportThread
            key={id}
            ticketId={id}
            api={staffSupportApi}
            staffView
            backTo="/admin/support"
            suggestDraft={aiOn ? async (ticketId) => (await assistantApi.supportDraft(ticketId)).text : undefined}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState icon={<Headset size={26} />} title="Chọn một yêu cầu để trả lời" description="Sinh viên thấy câu trả lời từ “Đội hỗ trợ CampusFlow”, không thấy tên nhân viên." />
          </div>
        )}
      </section>
    </div>
  )
}
