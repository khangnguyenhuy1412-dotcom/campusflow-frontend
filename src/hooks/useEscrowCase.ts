import { useQuery } from '@tanstack/react-query'
import { casesApi } from '../api/escrowCase'
import { useAuth } from '../auth/useAuth'

export function useEscrowCase(id: number, team: boolean, enabled = true) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['escrow-case', team, user?.id, id],
    queryFn: () => casesApi.detail(id, team), enabled,
    refetchInterval: q => q.state.data && q.state.data.row.stage !== 'DONE' ? 15000 : false,
  })
}
