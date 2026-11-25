import { useQuery } from '@tanstack/react-query'
import { blocksApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'

/** The signed-in user's block list (at most 50 entries are loaded, enough for a personal block list). */
export function useBlockedUsers() {
  const { status } = useAuth()
  return useQuery({ queryKey: ['blocks'], queryFn: () => blocksApi.list(), enabled: status === 'authenticated' })
}
