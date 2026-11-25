import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { followsApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { errorMessage } from '../lib/errors'

const IDS_KEY = ['following', 'ids']

/** Sellers the signed-in user follows, and a follow/unfollow toggle with an instant update. */
export function useFollowing() {
  const { status } = useAuth()
  const queryClient = useQueryClient()
  const ids = useQuery({
    queryKey: IDS_KEY,
    queryFn: followsApi.ids,
    enabled: status === 'authenticated',
    staleTime: 5 * 60_000,
    select: (list) => new Set(list),
  })

  const toggle = useMutation({
    mutationFn: ({ userId, following }: { userId: number; following: boolean }) =>
      following ? followsApi.unfollow(userId) : followsApi.follow(userId),
    onMutate: async ({ userId, following }) => {
      await queryClient.cancelQueries({ queryKey: IDS_KEY })
      const previous = queryClient.getQueryData<number[]>(IDS_KEY)
      queryClient.setQueryData<number[]>(IDS_KEY, (current = []) => (following ? current.filter((id) => id !== userId) : [...current, userId]))
      return { previous }
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData(IDS_KEY, context?.previous)
      toast.error(errorMessage(error))
    },
    onSuccess: (_data, { following }) => {
      if (!following) toast.success('Đã theo dõi. Bạn sẽ được báo khi người này đăng món mới.')
    },
    onSettled: (_data, _error, { userId }) => {
      void queryClient.invalidateQueries({ queryKey: ['following'] })
      void queryClient.invalidateQueries({ queryKey: ['profile', userId] })
    },
  })

  return {
    isFollowing: (userId: number) => ids.data?.has(userId) ?? false,
    toggle: (userId: number) => toggle.mutate({ userId, following: ids.data?.has(userId) ?? false }),
    pending: toggle.isPending,
  }
}
