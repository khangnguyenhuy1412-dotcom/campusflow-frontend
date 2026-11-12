import type { ExchangeStatus } from '../api/types'
import { EXCHANGE_STATUS_LABELS } from '../lib/format'
import { Badge } from './ui'

const TONES = {
  PENDING: 'amber',
  ACCEPTED: 'sky',
  COMPLETED: 'emerald',
  REJECTED: 'rose',
  CANCELLED: 'slate',
} as const

export function ExchangeStatusBadge({ status }: { status: ExchangeStatus }) {
  return (
    <Badge tone={TONES[status]} className="shrink-0">
      {EXCHANGE_STATUS_LABELS[status]}
    </Badge>
  )
}
