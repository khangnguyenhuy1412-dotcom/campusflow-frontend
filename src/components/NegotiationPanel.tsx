import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Check, HandCoins } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { exchangesApi } from '../api/endpoints'
import type { ExchangeRequest } from '../api/types'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { formatPrice, timeAgo } from '../lib/format'
import { Badge, Button, Card } from './ui'

/**
 * Price negotiation of a pending SALE request: who proposed what, whose turn it is, and the
 * buttons for that turn. The seller accepts the buyer's offer with the normal "Chấp nhận" button.
 */
export function NegotiationPanel({ request, isOwner, onUpdate }: { request: ExchangeRequest; isOwner: boolean; onUpdate: (updated: ExchangeRequest) => void }) {
  const queryClient = useQueryClient()
  const history = useQuery({ queryKey: ['exchanges', 'offers', request.id], queryFn: () => exchangesApi.offers(request.id) })
  const [amount, setAmount] = useState('')
  const myTurn = request.offerBy !== null && (isOwner ? request.offerBy === 'REQUESTER' : request.offerBy === 'OWNER')

  const done = (updated: ExchangeRequest, message: string) => {
    onUpdate(updated)
    setAmount('')
    void queryClient.invalidateQueries({ queryKey: ['exchanges', 'offers', request.id] })
    toast.success(message)
  }
  const counter = useMutation({
    mutationFn: () => exchangesApi.counterOffer(request.id, Number(amount)),
    onSuccess: (updated) => done(updated, 'Đã gửi giá mới'),
    onError: (error) => toast.error(errorMessage(error)),
  })
  const acceptCounter = useMutation({
    mutationFn: () => exchangesApi.acceptOffer(request.id),
    onSuccess: (updated) => done(updated, 'Đã chốt giá! Hai bạn có thể hẹn gặp.'),
    onError: (error) => toast.error(errorMessage(error)),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (Number(amount) >= 1000) counter.mutate()
  }

  if (request.offerPrice === null || request.offerBy === null) return null
  const listPrice = request.item.price

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
          <HandCoins size={20} />
        </span>
        <div className="min-w-0 flex-1 basis-52">
          <p className="font-semibold">Thương lượng giá</p>
          <p className="text-sm text-slate-500">Giá đăng {formatPrice(listPrice)}</p>
        </div>
        <Badge tone={myTurn ? 'amber' : 'slate'}>{myTurn ? 'Đến lượt bạn' : isOwner ? 'Chờ người mua trả lời' : 'Chờ người bán trả lời'}</Badge>
      </div>

      <ol className="space-y-2">
        {(history.data ?? []).map((offer, index) => {
          const mine = offer.byOwner === isOwner
          return (
            <li key={index} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div className={cn('rounded-2xl px-3.5 py-2 text-sm', mine ? 'bg-brand-50 text-brand-800' : 'bg-slate-100 text-slate-800')}>
                <span className="font-semibold tabular-nums">{formatPrice(offer.amount)}</span>
                <span className="ml-2 text-xs text-slate-500">
                  {offer.byOwner ? 'người bán' : 'người mua'} · {timeAgo(offer.createdAt)}
                </span>
              </div>
            </li>
          )
        })}
      </ol>

      {myTurn && (
        <div className="space-y-3 border-t border-slate-100 pt-3">
          {!isOwner && (
            <Button className="w-full" loading={acceptCounter.isPending} onClick={() => acceptCounter.mutate()}>
              <Check size={16} /> Đồng ý giá {formatPrice(request.offerPrice)}
            </Button>
          )}
          {isOwner && <p className="text-sm text-slate-600">Đồng ý mức {formatPrice(request.offerPrice)}? Bấm “Chấp nhận” bên dưới, hoặc trả giá lại:</p>}
          <form onSubmit={submit} className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="number"
                inputMode="numeric"
                min={1000}
                max={listPrice}
                step={1000}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="Giá bạn đề nghị"
                aria-label="Giá đề nghị"
                className="h-11 w-full rounded-xl border border-slate-200 bg-surface pl-4 pr-10 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">đ</span>
            </div>
            <Button type="submit" variant="secondary" loading={counter.isPending} disabled={Number(amount) < 1000}>
              Trả giá <ArrowRight size={16} />
            </Button>
          </form>
        </div>
      )}
    </Card>
  )
}
