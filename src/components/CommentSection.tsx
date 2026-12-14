import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { commentsApi } from '../api/endpoints'
import type { ItemComment, ItemDetail } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { errorMessage } from '../lib/errors'
import { timeAgo } from '../lib/format'
import { isAdmin } from '../lib/moderation'
import { StaffCommentTool } from './StaffTools'
import { ReportButton } from './ReportButton'
import { Avatar, Badge, Button, Card, ErrorBox, Spinner, TextArea } from './ui'

const MAX_LENGTH = 1000

export function CommentSection({ item }: { item: ItemDetail }) {
  const queryKey = ['comments', item.id]
  const comments = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => commentsApi.list(item.id, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.page + 1),
  })
  const total = comments.data?.pages[0]?.totalElements ?? 0

  return (
    <Card>
      <h2 className="mb-4 font-semibold">Hỏi đáp {total > 0 && <span className="text-slate-400">({total})</span>}</h2>
      <CommentComposer item={item} />
      <div className="mt-6 space-y-5">
        {comments.isPending ? (
          <Spinner />
        ) : comments.isError ? (
          <ErrorBox message={errorMessage(comments.error)} />
        ) : total === 0 ? (
          <p className="text-sm text-slate-500">Chưa có câu hỏi nào. Hãy là người đầu tiên!</p>
        ) : (
          comments.data.pages.flatMap((page) => page.content).map((comment) => (
            <CommentThread key={comment.id} comment={comment} item={item} />
          ))
        )}
      </div>
      {comments.hasNextPage && (
        <Button variant="secondary" className="mt-5 w-full" loading={comments.isFetchingNextPage} onClick={() => comments.fetchNextPage()}>
          Xem thêm bình luận
        </Button>
      )}
    </Card>
  )
}

/** Shows the form, or explains why the user cannot comment yet. */
function CommentComposer({ item, parentId, onDone }: { item: ItemDetail; parentId?: number; onDone?: () => void }) {
  const { user, status } = useAuth()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [content, setContent] = useState('')
  const create = useMutation({
    mutationFn: () => commentsApi.create(item.id, content.trim(), parentId),
    onSuccess: () => {
      setContent('')
      onDone?.()
      return queryClient.invalidateQueries({ queryKey: ['comments', item.id] })
    },
  })

  if (item.status !== 'AVAILABLE' && item.status !== 'IN_TRANSACTION') {
    return parentId ? null : <p className="text-sm text-slate-500">Tin này không còn nhận bình luận.</p>
  }
  if (status !== 'authenticated' || !user) {
    return parentId ? null : (
      <p className="text-sm text-slate-600">
        <Link to="/login" state={{ from: location.pathname }} className="font-medium text-brand-700 hover:underline">
          Đăng nhập
        </Link>{' '}
        để đặt câu hỏi cho người đăng.
      </p>
    )
  }
  if (isAdmin(user.roles)) {
    // Admins moderate comments (hide / restore) but do not join the conversation
    return parentId ? null : <p className="text-sm text-slate-500">Tài khoản quản trị chỉ xem và kiểm duyệt bình luận.</p>
  }
  if (!user.verified) {
    return parentId ? null : (
      <p className="text-sm text-slate-600">
        <Link to="/verify-email" className="font-medium text-brand-700 hover:underline">
          Xác thực email sinh viên
        </Link>{' '}
        để bình luận.
      </p>
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (content.trim()) create.mutate()
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <TextArea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        maxLength={MAX_LENGTH}
        rows={parentId ? 2 : 3}
        autoFocus={Boolean(parentId)}
        placeholder={parentId ? 'Viết câu trả lời...' : 'Hỏi về tình trạng, giá, nơi giao nhận...'}
        aria-label={parentId ? 'Trả lời' : 'Bình luận'}
      />
      {create.isError && <ErrorBox message={errorMessage(create.error)} />}
      <div className="flex items-center justify-end gap-2">
        <span className="mr-auto text-xs text-slate-400">
          {content.length}/{MAX_LENGTH}
        </span>
        {onDone && (
          <Button type="button" variant="ghost" onClick={onDone}>
            Hủy
          </Button>
        )}
        <Button type="submit" loading={create.isPending} disabled={!content.trim()}>
          {parentId ? 'Trả lời' : 'Gửi'}
        </Button>
      </div>
    </form>
  )
}

function CommentThread({ comment, item }: { comment: ItemComment; item: ItemDetail }) {
  const { user } = useAuth()
  const [replying, setReplying] = useState(false)
  const canReply = user?.verified && !isAdmin(user.roles) && comment.state === 'VISIBLE'

  return (
    <div>
      <CommentBody comment={comment} item={item} onReply={canReply ? () => setReplying(true) : undefined} />
      {(comment.replies.length > 0 || replying) && (
        <div className="mt-3 space-y-3 border-l-2 border-line pl-4 sm:ml-12">
          {comment.replies.map((reply) => (
            <CommentBody key={reply.id} comment={reply} item={item} />
          ))}
          {replying && <CommentComposer item={item} parentId={comment.id} onDone={() => setReplying(false)} />}
        </div>
      )}
    </div>
  )
}

function CommentBody({ comment, item, onReply }: { comment: ItemComment; item: ItemDetail; onReply?: () => void }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: () => commentsApi.remove(item.id, comment.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['comments', item.id] }),
  })

  if (comment.state !== 'VISIBLE' || !comment.author) {
    return (
      <p className="flex flex-wrap items-center gap-3 text-sm italic text-slate-400">
        {comment.state === 'HIDDEN' ? 'Bình luận đã bị ẩn bởi quản trị viên.' : 'Bình luận đã bị xóa.'}
        {comment.state === 'HIDDEN' && (
          <span className="text-xs not-italic">
            <StaffCommentTool commentId={comment.id} itemId={item.id} hidden />
          </span>
        )}
      </p>
    )
  }

  // Same rule as the backend: the author or the item owner may delete
  const canDelete = user !== null && (user.id === comment.author.id || user.id === item.owner.id)

  return (
    <div className="flex gap-3">
      <Avatar name={comment.author.fullName} url={comment.author.avatarUrl} size={36} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">{comment.author.fullName}</span>
          {comment.seller && <Badge tone="sky">Người đăng</Badge>}
          <span className="text-xs text-slate-400">{timeAgo(comment.createdAt)}</span>
        </div>
        <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-700">{comment.content}</p>
        <div className="mt-1 flex gap-3 text-xs">
          {onReply && (
            <button onClick={onReply} className="text-slate-500 hover:text-brand-700">
              Trả lời
            </button>
          )}
          {user?.id !== comment.author.id && <ReportButton targetType="COMMENT" targetId={comment.id} />}
          {user?.id !== comment.author.id && <StaffCommentTool commentId={comment.id} itemId={item.id} hidden={false} />}
          {canDelete && (
            <button
              onClick={() => {
                if (window.confirm('Xóa bình luận này?')) remove.mutate()
              }}
              disabled={remove.isPending}
              className="text-slate-500 hover:text-red-600"
            >
              Xóa
            </button>
          )}
        </div>
        {remove.isError && <p className="mt-1 text-xs text-red-600">{errorMessage(remove.error)}</p>}
      </div>
    </div>
  )
}
