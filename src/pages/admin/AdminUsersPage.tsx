import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, Search, ShieldCheck, ShieldPlus, Unlock, Users } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { adminApi } from '../../api/endpoints'
import type { AdminUser } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { Pagination } from '../../components/Pagination'
import { Avatar, Badge, Button, EmptyState, ErrorBox, Modal, PageHeader, Skeleton, Tabs, TextArea } from '../../components/ui'
import { errorMessage } from '../../lib/errors'
import { formatDate } from '../../lib/format'

type StatusFilter = 'ALL' | 'ACTIVE' | 'BANNED'

export function AdminUsersPage() {
  const [params, setParams] = useSearchParams()
  const status: StatusFilter = params.get('status') === 'BANNED' ? 'BANNED' : params.get('status') === 'ACTIVE' ? 'ACTIVE' : 'ALL'
  const query = params.get('q') ?? ''
  const page = Number(params.get('page')) || 0
  const [search, setSearch] = useState(query)
  const [banning, setBanning] = useState<AdminUser | null>(null)

  const users = useQuery({
    queryKey: ['admin', 'users', query, status, page],
    queryFn: () => adminApi.users(query || undefined, status === 'ALL' ? undefined : status, page),
    placeholderData: keepPreviousData,
  })

  function set(changes: Record<string, string | undefined>) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    set({ q: search.trim() || undefined })
  }

  return (
    <div>
      <PageHeader title="Người dùng" subtitle="Tìm kiếm, khóa/mở khóa tài khoản và cấp quyền kiểm duyệt." />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <form onSubmit={submit} className="relative min-w-60 flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm theo tên hoặc email, Enter để tìm"
            className="h-10 w-full rounded-xl border border-slate-200 bg-surface pl-10 pr-4 text-sm shadow-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10"
          />
        </form>
        <Tabs<StatusFilter>
          value={status}
          onChange={(value) => set({ status: value === 'ALL' ? undefined : value })}
          tabs={[
            { value: 'ALL', label: 'Tất cả' },
            { value: 'ACTIVE', label: 'Đang hoạt động' },
            { value: 'BANNED', label: 'Bị khóa' },
          ]}
        />
      </div>

      {users.isPending ? (
        <Skeleton className="h-96" />
      ) : users.isError ? (
        <ErrorBox message={errorMessage(users.error)} />
      ) : users.data.content.length === 0 ? (
        <EmptyState icon={<Users size={26} />} title="Không tìm thấy người dùng" />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-surface shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Người dùng</th>
                    <th className="hidden px-4 py-3 font-semibold 2xl:table-cell">Trường</th>
                    <th className="px-4 py-3 font-semibold">Vai trò</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Uy tín</th>
                    <th className="hidden px-4 py-3 font-semibold xl:table-cell">Tham gia</th>
                    <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.data.content.map((user) => (
                    <UserRow key={user.id} user={user} onBan={() => setBanning(user)} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination page={users.data.page} totalPages={users.data.totalPages} onChange={(next) => set({ page: next ? String(next) : undefined })} />
        </>
      )}
      {banning && <BanModal user={banning} onClose={() => setBanning(null)} />}
    </div>
  )
}

function UserRow({ user, onBan }: { user: AdminUser; onBan: () => void }) {
  const { user: me } = useAuth()
  const queryClient = useQueryClient()
  const isModerator = user.roles.includes('ROLE_MODERATOR')
  const isAdminUser = user.roles.includes('ROLE_ADMIN')
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] })
  const unban = useMutation({
    mutationFn: () => adminApi.unban(user.id),
    onSuccess: async () => {
      await refresh()
      toast.success(`Đã mở khóa ${user.fullName}`)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const moderator = useMutation({
    mutationFn: () => adminApi.setModerator(user.id, !isModerator),
    onSuccess: async () => {
      await refresh()
      toast.success(isModerator ? 'Đã thu hồi quyền kiểm duyệt' : 'Đã cấp quyền kiểm duyệt')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const self = me?.id === user.id

  return (
    <tr className={user.active ? '' : 'bg-rose-50/40'}>
      <td className="px-4 py-3">
        <Link to={`/users/${user.id}`} className="flex items-center gap-3">
          <Avatar name={user.fullName} url={null} size={34} />
          <span className="min-w-0">
            <span className="flex items-center gap-1 font-medium text-slate-900">
              {user.fullName}
              {user.verified && <ShieldCheck size={14} className="text-emerald-500" />}
            </span>
            <span className="block truncate text-xs text-slate-500">{user.email}</span>
          </span>
        </Link>
        {!user.active && user.banReason && <p className="mt-1 text-xs text-rose-600">Khóa: {user.banReason}</p>}
      </td>
      <td className="hidden max-w-48 truncate px-4 py-3 text-slate-600 2xl:table-cell">{user.university ?? '—'}</td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-1">
          {isAdminUser && <Badge tone="violet">Admin</Badge>}
          {isModerator && <Badge tone="sky">Kiểm duyệt</Badge>}
          {!user.active && <Badge tone="rose">Bị khóa</Badge>}
          {!isAdminUser && !isModerator && user.active && <Badge>Sinh viên</Badge>}
        </div>
      </td>
      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-600">
        {user.reviewCount > 0 && user.reputationScore !== null ? `${user.reputationScore.toFixed(1)}★ (${user.reviewCount})` : '—'}
      </td>
      <td className="hidden whitespace-nowrap px-4 py-3 text-slate-500 xl:table-cell">{formatDate(user.createdAt)}</td>
      <td className="px-4 py-3">
        {!self && !isAdminUser && (
          <div className="flex justify-end gap-1.5 whitespace-nowrap">
            <Button size="sm" variant="ghost" loading={moderator.isPending} onClick={() => moderator.mutate()} title={isModerator ? 'Thu hồi quyền kiểm duyệt' : 'Cấp quyền kiểm duyệt'}>
              <ShieldPlus size={14} className={isModerator ? 'text-sky-600' : undefined} />
            </Button>
            {user.active ? (
              <Button size="sm" variant="danger" onClick={onBan}>
                <Ban size={14} /> Khóa
              </Button>
            ) : (
              <Button size="sm" variant="secondary" loading={unban.isPending} onClick={() => unban.mutate()}>
                <Unlock size={14} /> Mở khóa
              </Button>
            )}
          </div>
        )}
      </td>
    </tr>
  )
}

function BanModal({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [reason, setReason] = useState('')
  const ban = useMutation({
    mutationFn: () => adminApi.ban(user.id, reason.trim()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] })
      toast.success(`Đã khóa tài khoản ${user.fullName}`)
      onClose()
    },
  })
  return (
    <Modal open onClose={onClose} title={`Khóa tài khoản ${user.fullName}`}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          Người dùng sẽ bị đăng xuất khỏi mọi thiết bị, các tin đang mở bị ẩn và giao dịch đang diễn ra bị hủy. Lý do được gửi qua email.
        </p>
        <TextArea label="Lý do khóa" rows={3} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="VD: Lừa đảo nhận cọc nhưng không giao hàng (báo cáo #12)" />
        {ban.isError && <ErrorBox message={errorMessage(ban.error)} />}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button loading={ban.isPending} disabled={!reason.trim()} onClick={() => ban.mutate()} className="!bg-none bg-rose-600 shadow-rose-500/25">
            Khóa tài khoản
          </Button>
        </div>
      </div>
    </Modal>
  )
}
