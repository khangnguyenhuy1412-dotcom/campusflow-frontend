import { useMutation, useQuery } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { aiApi } from '../api/endpoints'
import type { AiSuggestion } from '../api/types'
import { errorMessage } from '../lib/errors'

/**
 * "✨ Gợi ý bằng AI": sends the title (and the first photo, if any) to the server, which asks
 * Claude for a category, condition, title and description. Hidden when the server has no AI key.
 * The student reviews and edits everything before posting.
 */
export function AiSuggestButton({ title, photo, onSuggestion }: { title: string; photo: File | null; onSuggestion: (suggestion: AiSuggestion) => void }) {
  const status = useQuery({ queryKey: ['ai', 'status'], queryFn: aiApi.status, staleTime: 10 * 60_000, retry: false })
  const suggest = useMutation({
    mutationFn: () => aiApi.suggest(title.trim(), photo),
    onSuccess: (suggestion) => {
      onSuggestion(suggestion)
      toast.success('Đã điền gợi ý. Hãy kiểm tra lại và thay các chỗ [trong ngoặc vuông] bằng thông tin thật.')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  if (!status.data?.enabled) return null

  const tooShort = title.trim().length < 3
  return (
    <button
      type="button"
      onClick={() => suggest.mutate()}
      disabled={tooShort || suggest.isPending}
      title={tooShort ? 'Nhập tiêu đề trước (ít nhất 3 ký tự)' : photo ? 'Dùng tiêu đề và ảnh đầu tiên' : 'Dùng tiêu đề (thêm ảnh để gợi ý chính xác hơn)'}
      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-500 to-fuchsia-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50"
    >
      <Sparkles size={14} className={suggest.isPending ? 'animate-spin' : ''} />
      {suggest.isPending ? 'Đang gợi ý…' : 'Gợi ý bằng AI'}
    </button>
  )
}
