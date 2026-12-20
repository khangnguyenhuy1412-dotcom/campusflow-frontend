import { useQuery } from '@tanstack/react-query'
import { aiApi } from '../api/endpoints'

/** Whether the server has AI turned on (cached for the session). */
export function useAiEnabled(): boolean {
  const status = useQuery({ queryKey: ['ai', 'status'], queryFn: aiApi.status, staleTime: Infinity, retry: false })
  return status.data?.enabled ?? false
}

/** Reads a nested fact like "seller.rating" from an AI note's facts. */
export function fact(facts: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => (value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined), facts)
}
