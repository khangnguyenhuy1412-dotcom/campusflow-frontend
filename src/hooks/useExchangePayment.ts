import { useQuery } from '@tanstack/react-query'
import { paymentsApi } from '../api/endpoints'
import type { ExchangeRequest } from '../api/types'

export function useExchangePayment(request: ExchangeRequest) {
  const payable = request.item.itemType === 'SALE' && (request.item.price ?? 0) > 0
  return useQuery({
    queryKey: ['payment', request.id],
    queryFn: async () => (await paymentsApi.latest(request.id)) ?? null,
    enabled: payable && request.status !== 'PENDING' && request.status !== 'REJECTED',
    refetchOnMount: 'always',
  })
}
