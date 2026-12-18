import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { errorMessage } from '../lib/errors'

export const money = (n: number) => n.toLocaleString('vi-VN') + ' ₫'

export function useWalletAction(done: () => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (execute: () => Promise<void>) => execute(),
    onSuccess: () => { done(); toast.success('Đã cập nhật ví mô phỏng') },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => client.invalidateQueries({ queryKey: ['sim-wallet'] }),
  })
}
