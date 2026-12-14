import { useMutation } from '@tanstack/react-query'
import { RefreshCw, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import type { AiInsight } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { useAiEnabled } from '../lib/aiStatus'
import { errorMessage } from '../lib/errors'
import { isAdmin } from '../lib/moderation'
import { timeAgo } from '../lib/format'
import { AssistantText } from './AssistantText'
import { Button, ErrorBox, Spinner } from './ui'

/**
 * An AI note loaded on demand (each load may cost an API call; the server caches it until the facts
 * change). The raw facts are shown next to it, and it always says the AI can be wrong: people decide.
 */
export function AiInsightCard({
  title,
  description,
  buttonLabel = 'Xem nhận xét AI',
  load,
  renderFacts,
  className = '',
}: {
  title: string
  description?: string
  buttonLabel?: string
  load: () => Promise<AiInsight>
  renderFacts?: (facts: Record<string, unknown>) => ReactNode
  className?: string
}) {
  const note = useMutation({ mutationFn: load })
  const data = note.data

  return (
    <section className={`space-y-2 rounded-2xl border border-brand-100 bg-brand-50/40 p-4 text-sm dark:border-slate-700 dark:bg-slate-900/40 ${className}`}>
      <div className="flex items-center gap-2">
        <Sparkles size={16} className="text-brand-600" />
        <p className="font-semibold">{title}</p>
        {data && (
          <button onClick={() => note.mutate()} className="ml-auto text-slate-400 hover:text-slate-600" aria-label="Tải lại" title="Tải lại">
            <RefreshCw size={14} />
          </button>
        )}
      </div>
      {!data && !note.isPending && (
        <>
          {description && <p className="text-slate-600">{description}</p>}
          <Button size="sm" variant="secondary" onClick={() => note.mutate()}>
            <Sparkles size={14} /> {buttonLabel}
          </Button>
        </>
      )}
      {note.isPending && <Spinner label="AI đang xem..." />}
      {note.isError && <ErrorBox message={errorMessage(note.error)} />}
      {data && (
        <>
          {data.text ? (
            <div className="whitespace-pre-line break-words text-slate-800 dark:text-slate-200">
              <AssistantText text={data.text} />
            </div>
          ) : (
            <p className="text-slate-500">AI đang tắt trên máy chủ; dưới đây là dữ kiện để bạn tự đánh giá.</p>
          )}
          {renderFacts && <div className="rounded-xl bg-surface p-3 text-xs text-slate-600 ring-1 ring-line">{renderFacts(data.facts)}</div>}
          <p className="text-xs text-slate-400">
            AI có thể sai, chỉ để tham khảo; hãy xem dữ kiện gốc trước khi quyết định.
            {data.generatedAt && ` Viết ${timeAgo(data.generatedAt)}.`}
          </p>
        </>
      )}
    </section>
  )
}

/** Shows only for signed-in, verified students when AI is on (notes cost money; browsing guests see nothing). */
export function StudentAiInsightCard(props: Parameters<typeof AiInsightCard>[0]) {
  const { user } = useAuth()
  const enabled = useAiEnabled()
  if (!user?.verified || isAdmin(user.roles) || !enabled) return null
  return <AiInsightCard {...props} />
}
