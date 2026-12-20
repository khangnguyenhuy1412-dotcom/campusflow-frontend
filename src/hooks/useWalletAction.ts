import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { errorMessage } from '../lib/errors'

export const money = (n: number) => n.toLocaleString('vi-VN') + ' ₫'

/** Runs one wallet change, then refreshes every wallet and finance view. */
export function useWalletAction(done: () => void, success = 'Đã cập nhật ví') {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (execute: () => Promise<unknown>) => execute(),
    onSuccess: () => { done(); toast.success(success) },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => client.invalidateQueries({ queryKey: ['wallet'] }),
  })
}
