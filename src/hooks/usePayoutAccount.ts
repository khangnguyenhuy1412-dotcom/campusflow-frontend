import { useQuery } from '@tanstack/react-query'
import { paymentsApi } from '../api/endpoints'

/** The user's payout account (null when none yet), shared by every place that shows or edits it. */
export function usePayoutAccount() {
  return useQuery({ queryKey: ['payout-account'], queryFn: async () => (await paymentsApi.payoutAccount()) ?? null })
}
