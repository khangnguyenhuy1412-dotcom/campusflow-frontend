import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { favoritesApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { errorMessage } from '../lib/errors'

const IDS_KEY = ['favorites', 'ids']

/**
 * The ids of the signed-in user's saved listings (one request for the whole app) and a toggle
 * that updates the heart immediately and rolls back if the server refuses.
 */
export function useFavorites() {
  const { status } = useAuth()
  const queryClient = useQueryClient()
  const ids = useQuery({
    queryKey: IDS_KEY,
    queryFn: favoritesApi.ids,
    enabled: status === 'authenticated',
    staleTime: 5 * 60_000,
    select: (list) => new Set(list),
  })

  const toggle = useMutation({
    mutationFn: ({ itemId, saved }: { itemId: number; saved: boolean }) => (saved ? favoritesApi.remove(itemId) : favoritesApi.add(itemId)),
    onMutate: async ({ itemId, saved }) => {
      await queryClient.cancelQueries({ queryKey: IDS_KEY })
      const previous = queryClient.getQueryData<number[]>(IDS_KEY)
      queryClient.setQueryData<number[]>(IDS_KEY, (current = []) => (saved ? current.filter((id) => id !== itemId) : [...current, itemId]))
      return { previous }
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData(IDS_KEY, context?.previous)
      toast.error(errorMessage(error))
    },
    onSuccess: (_data, { saved }) => {
      if (!saved) toast.success('Đã lưu tin. Xem lại trong mục “Tin đã lưu”.')
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['favorites'] })
    },
  })

  return {
    isSaved: (itemId: number) => ids.data?.has(itemId) ?? false,
    toggle: (itemId: number) => toggle.mutate({ itemId, saved: ids.data?.has(itemId) ?? false }),
    enabled: status === 'authenticated',
  }
}
