import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Package, Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { usersApi } from '../api/endpoints'
import type { ItemStatus } from '../api/types'
import { ItemCard, ItemCardSkeleton, ItemGrid } from '../components/ItemCard'
import { Pagination } from '../components/Pagination'
import { EmptyState, ErrorBox, PageHeader, Tabs } from '../components/ui'
import { errorMessage } from '../lib/errors'

type Filter = 'ALL' | Extract<ItemStatus, 'AVAILABLE' | 'IN_TRANSACTION' | 'COMPLETED' | 'HIDDEN' | 'REMOVED'>

const TABS: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'AVAILABLE', label: 'Đang mở' },
  { value: 'IN_TRANSACTION', label: 'Đang giao dịch' },
  { value: 'COMPLETED', label: 'Đã xong' },
  { value: 'HIDDEN', label: 'Đang ẩn' },
  { value: 'REMOVED', label: 'Bị gỡ' },
]

export function MyItemsPage() {
  const [params, setParams] = useSearchParams()
  const filter = TABS.find((tab) => tab.value === params.get('status'))?.value ?? 'ALL'
  const page = Number(params.get('page')) || 0
  const items = useQuery({
    queryKey: ['my-items', filter, page],
    queryFn: () => usersApi.myItems(filter === 'ALL' ? undefined : filter, page),
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <PageHeader
        title="Tin đăng của tôi"
        subtitle="Quản lý, chỉnh sửa và theo dõi trạng thái các món bạn đã đăng."
        actions={
          <Link to="/items/new" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-gradient px-4 text-sm font-semibold text-white shadow-md shadow-brand-500/25">
            <Plus size={18} /> Đăng tin mới
          </Link>
        }
      />
      <div className="mb-5">
        <Tabs<Filter> value={filter} onChange={(value) => setParams(value === 'ALL' ? {} : { status: value })} tabs={TABS} />
      </div>
      {items.isPending ? (
        <ItemGrid>
          {[0, 1, 2, 3].map((index) => (
            <ItemCardSkeleton key={index} />
          ))}
        </ItemGrid>
      ) : items.isError ? (
        <ErrorBox message={errorMessage(items.error)} />
      ) : items.data.content.length === 0 ? (
        <EmptyState
          icon={<Package size={26} />}
          title="Chưa có tin nào ở đây"
          description="Đồ không dùng nữa? Đăng lên để bạn khác cùng trường sử dụng tiếp."
          action={
            <Link to="/items/new" className="inline-flex items-center gap-1 rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">
              <Plus size={16} /> Đăng tin đầu tiên
            </Link>
          }
        />
      ) : (
        <>
          <ItemGrid>
            {items.data.content.map((item) => (
              <ItemCard key={item.id} item={item} showStatus />
            ))}
          </ItemGrid>
          <Pagination
            page={items.data.page}
            totalPages={items.data.totalPages}
            onChange={(next) => {
              const nextParams = new URLSearchParams(params)
              if (next) nextParams.set('page', String(next))
              else nextParams.delete('page')
              setParams(nextParams)
            }}
          />
        </>
      )}
    </div>
  )
}
