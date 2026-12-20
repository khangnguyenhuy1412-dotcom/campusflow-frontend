import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Package, Star } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { aiApi, exchangesApi, usersApi } from '../api/endpoints'
import { StaffReviewTool, StaffUserTools } from '../components/StaffTools'
import type { Review } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { ItemCard, ItemCardSkeleton, ItemGrid } from '../components/ItemCard'
import { rewardsApi } from '../api/rewards'
import { BadgeList, PinnedBadges } from '../components/BadgeList'
import { WeeklyTitles } from '../components/WeeklyHighlights'
import { ProfileHeader } from '../components/ProfileHeader'
import { StudentAiInsightCard } from '../components/AiInsightCard'
import { ReportButton } from '../components/ReportButton'
import { ReviewBadges } from '../components/ReviewHub'
import { Avatar, Button, Card, EmptyState, ErrorBox, Skeleton, Stars, Tabs, TextArea } from '../components/ui'
import { errorMessage } from '../lib/errors'
import { timeAgo } from '../lib/format'
import { NotFoundPage } from './NotFoundPage'

type Tab = 'items' | 'reviews' | 'badges'

export function ProfilePage() {
  const id = Number(useParams().id)
  const valid = Number.isInteger(id) && id > 0
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('items')
  const profile = useQuery({ queryKey: ['profile', id], queryFn: () => usersApi.profile(id), enabled: valid })
  const isMe = user?.id === id
  const decor = useQuery({
    queryKey: ['rewards', 'profile', id], queryFn: () => rewardsApi.profile(id),
    enabled: valid && !!profile.data, retry: false, refetchInterval: 60_000,
  })
  const badges = useQuery({
    queryKey: ['badges', id, isMe ? 'owner' : 'public'],
    queryFn: () => isMe ? usersApi.myBadges() : usersApi.badges(id),
    enabled: valid && !!profile.data,
    staleTime: 0,
  })

  if (!valid) return <NotFoundPage />
  if (profile.isError) return <ErrorBox message={errorMessage(profile.error)} />

  return (
    <div className="member-profile space-y-6" data-rewards={decor.data?.join(' ')}>
      {profile.data ? (
        <ProfileHeader key={id} profile={profile.data} isMe={isMe} decor={decor.data} />
      ) : (
        <Skeleton className="h-80" />
      )}

      {profile.data && (
        <div className="profile-honors">
          <WeeklyTitles userId={id} />
          {badges.data && <PinnedBadges badges={badges.data} open={() => setTab('badges')} />}
        </div>
      )}

      {profile.data && !isMe && <StaffUserTools userId={profile.data.id} name={profile.data.fullName} />}

      {profile.data && !isMe && profile.data.reviewCount > 0 && (
        <StudentAiInsightCard
          title="AI tóm tắt uy tín"
          description="AI đọc các đánh giá để tóm tắt điều người khác khen, chê và độ tin cậy của các đánh giá."
          load={() => aiApi.profileSummary(profile.data.id)}
        />
      )}

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'items', label: 'Tin đang đăng' },
          { value: 'reviews', label: 'Đánh giá' },
          { value: 'badges', label: 'Thành tích' },
        ]}
      />
      {tab === 'items' && <UserItems userId={id} />}
      {tab === 'reviews' && <UserReviews userId={id} isMe={isMe} />}
      {tab === 'badges' && (
        badges.isPending ? <Skeleton className="h-64" /> :
        badges.isError ? <ErrorBox message={errorMessage(badges.error)} /> :
        <BadgeList key={id} userId={id} badges={badges.data} isMe={isMe} />
      )}
    </div>
  )
}

function UserItems({ userId }: { userId: number }) {
  const items = useInfiniteQuery({
    queryKey: ['user-items', userId],
    queryFn: ({ pageParam }) => usersApi.items(userId, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.page + 1),
  })
  if (items.isPending)
    return (
      <ItemGrid>
        {[0, 1, 2, 3].map((index) => (
          <ItemCardSkeleton key={index} />
        ))}
      </ItemGrid>
    )
  if (items.isError) return <ErrorBox message={errorMessage(items.error)} />
  const all = items.data.pages.flatMap((page) => page.content)
  if (!all.length) return <EmptyState icon={<Package size={26} />} title="Chưa có tin nào đang mở" />
  return (
    <div className="space-y-5">
      <ItemGrid>
        {all.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </ItemGrid>
      {items.hasNextPage && (
        <Button variant="secondary" className="mx-auto flex" loading={items.isFetchingNextPage} onClick={() => items.fetchNextPage()}>
          Xem thêm
        </Button>
      )}
    </div>
  )
}

function UserReviews({ userId, isMe }: { userId: number; isMe: boolean }) {
  const reviews = useInfiniteQuery({
    queryKey: ['user-reviews', userId],
    queryFn: ({ pageParam }) => usersApi.reviews(userId, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.page + 1),
  })
  if (reviews.isPending) return <Skeleton className="h-32" />
  if (reviews.isError) return <ErrorBox message={errorMessage(reviews.error)} />
  const all = reviews.data.pages.flatMap((page) => page.content)
  if (!all.length) return <EmptyState icon={<Star size={26} />} title="Chưa có đánh giá" description="Đánh giá xuất hiện sau mỗi giao dịch hoàn tất." />
  return (
    <div className="max-w-3xl space-y-3">
      {all.map((review) => (
        <ReviewCard key={review.id} review={review} canReply={isMe} userId={userId} />
      ))}
      {reviews.hasNextPage && (
        <Button variant="secondary" loading={reviews.isFetchingNextPage} onClick={() => reviews.fetchNextPage()}>
          Xem thêm
        </Button>
      )}
    </div>
  )
}

function ReviewCard({ review, canReply, userId }: { review: Review; canReply: boolean; userId: number }) {
  const queryClient = useQueryClient()
  const [replying, setReplying] = useState(false)
  const [reply, setReply] = useState('')
  const send = useMutation({
    mutationFn: () => exchangesApi.replyToReview(review.id, reply.trim()),
    onSuccess: () => {
      setReplying(false)
      toast.success('Đã trả lời đánh giá')
      void queryClient.invalidateQueries({ queryKey: ['user-reviews', userId] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <Card>
      <div className="flex items-start gap-3">
        <Link to={`/users/${review.reviewer.id}`}>
          <Avatar name={review.reviewer.fullName} url={review.reviewer.avatarUrl} size={40} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link to={`/users/${review.reviewer.id}`} className="font-semibold hover:underline">
              {review.reviewer.fullName}
            </Link>
            <Stars value={review.rating} size={14} />
            <span className="text-xs text-slate-400">{timeAgo(review.createdAt)}</span>
            <ReviewBadges review={review} />
            {!canReply && <ReportButton targetType="REVIEW" targetId={review.id} variant="icon" className="ml-auto" />}
            {!canReply && <StaffReviewTool reviewId={review.id} userId={userId} />}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">Giao dịch: {review.itemTitle}</p>
          {review.comment && <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{review.comment}</p>}
          {review.reply ? (
            <div className="mt-3 rounded-xl border-l-4 border-brand-300 bg-brand-50/50 px-3 py-2 text-sm">
              <p className="text-xs font-semibold text-brand-700">Phản hồi của người được đánh giá</p>
              <p className="mt-0.5 whitespace-pre-line text-slate-700">{review.reply}</p>
            </div>
          ) : canReply && !replying ? (
            <button onClick={() => setReplying(true)} className="mt-2 text-sm font-medium text-brand-600 hover:text-brand-800">
              Trả lời đánh giá
            </button>
          ) : null}
          {replying && (
            <div className="mt-3 space-y-2">
              <TextArea rows={2} maxLength={1000} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Giải thích hoặc cảm ơn người đánh giá..." autoFocus />
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setReplying(false)}>
                  Hủy
                </Button>
                <Button size="sm" loading={send.isPending} disabled={!reply.trim()} onClick={() => send.mutate()}>
                  Gửi
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
