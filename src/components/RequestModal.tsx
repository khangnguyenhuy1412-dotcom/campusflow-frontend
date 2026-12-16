import { useMutation, useQuery } from '@tanstack/react-query'
import { Handshake, PackagePlus, Truck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { assetUrl } from '../api/client'
import { exchangesApi, usersApi } from '../api/endpoints'
import type { DeliveryMethod, ItemDetail } from '../api/types'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { priceLabel, REQUEST_ACTION_LABELS } from '../lib/format'
import { Button, ErrorBox, Modal, Spinner, TextArea } from './ui'

const PLACEHOLDERS = {
  SALE: 'Chào bạn, mình muốn mua món này. Mình có thể nhận vào chiều mai ở cổng trường được không?',
  GIVEAWAY: 'Chào bạn, mình đang cần món này để học. Cảm ơn bạn nhiều nếu được nhận nhé!',
  EXCHANGE: 'Chào bạn, mình muốn đổi bằng cuốn Clean Code (còn mới 90%). Mình gặp ở thư viện chiều thứ 5 được không?',
}

/** Sends a buy / take / exchange request for a listing. */
export function RequestModal({ item, open, onClose }: { item: ItemDetail; open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const [offeredId, setOfferedId] = useState<number | null>(null)
  const [haggle, setHaggle] = useState(false)
  const [offerPrice, setOfferPrice] = useState('')
  const isSale = item.itemType === 'SALE' && item.price > 0
  const offer = haggle && isSale && offerPrice ? Number(offerPrice) : undefined
  const offerInvalid = offer !== undefined && (offer < 1000 || offer >= item.price)
  const isExchange = item.itemType === 'EXCHANGE'
  const [delivery, setDelivery] = useState<DeliveryMethod>('MEETUP')
  const [address, setAddress] = useState('')
  const isGift = item.itemType === 'GIVEAWAY'
  // Swaps always happen in person; sales and gifts can be posted when the lister allows it
  const canShip = (isSale || isGift) && item.shippingAvailable
  const shipping = canShip && delivery === 'SHIPPING'
  const addressInvalid = shipping && address.trim().length < 10
  const myItems = useQuery({
    queryKey: ['my-items', 'AVAILABLE', 'offer'],
    queryFn: () => usersApi.myItems('AVAILABLE'),
    enabled: open && isExchange,
  })

  const send = useMutation({
    mutationFn: () =>
      exchangesApi.create(item.id, message.trim() || null, offeredId ?? undefined, offer, {
        method: shipping ? 'SHIPPING' : 'MEETUP',
        address: shipping ? address.trim() : undefined,
      }),
    onSuccess: (request) => {
      toast.success('Đã gửi yêu cầu! Người đăng sẽ nhận được thông báo.')
      onClose()
      navigate(`/exchanges/${request.id}`)
    },
  })

  return (
    <Modal open={open} onClose={onClose} title={REQUEST_ACTION_LABELS[item.itemType]} size={isExchange ? 'lg' : 'md'}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl bg-mist p-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-200">
            {item.images[0] && <img src={assetUrl(item.images.find((image) => image.primary)?.thumbnailUrl ?? item.images[0].url) ?? undefined} alt="" className="h-full w-full object-cover" />}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{item.title}</p>
            <p className="text-sm font-semibold text-brand-700">{priceLabel(item.itemType, item.price)}</p>
          </div>
        </div>

        {isExchange && (
          <div>
            <p className="mb-1 text-sm font-medium text-slate-700">Món bạn đưa ra để đổi</p>
            <p className="mb-2 text-xs text-slate-500">
              Chọn một món đã đăng, hoặc không cần chọn: chỉ cần ghi món bạn muốn đổi trong lời nhắn. Nên nhắn hỏi người đăng trước.
              Trao đổi luôn gặp trực tiếp.
            </p>
            {myItems.isPending ? (
              <Spinner />
            ) : !myItems.data?.content.length ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">
                Bạn chưa có tin nào đang mở. Ghi món muốn đổi trong lời nhắn bên dưới, hoặc
                <Link to="/items/new" className="ml-1 inline-flex items-center gap-1 font-medium text-brand-600">
                  <PackagePlus size={16} /> đăng món đó
                </Link>
              </div>
            ) : (
              <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                {myItems.data.content.map((mine) => (
                  <button
                    key={mine.id}
                    type="button"
                    onClick={() => setOfferedId(offeredId === mine.id ? null : mine.id)}
                    className={cn(
                      'overflow-hidden rounded-xl border-2 text-left transition',
                      offeredId === mine.id ? 'border-brand-500 ring-4 ring-brand-500/10' : 'border-line hover:border-slate-300',
                    )}
                  >
                    <div className="aspect-[4/3] bg-slate-100">
                      {mine.thumbnailUrl && <img src={assetUrl(mine.thumbnailUrl) ?? undefined} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <p className="line-clamp-2 p-2 text-xs font-medium">{mine.title}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {isSale && (
          <div className="rounded-2xl border border-line p-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input type="checkbox" checked={haggle} onChange={(event) => setHaggle(event.target.checked)} className="h-4 w-4 accent-brand-600" />
              Trả giá (đề nghị mức giá thấp hơn)
            </label>
            {haggle && (
              <div className="mt-3">
                <div className="relative">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1000}
                    step={1000}
                    value={offerPrice}
                    onChange={(event) => setOfferPrice(event.target.value)}
                    placeholder={`Thấp hơn ${priceLabel(item.itemType, item.price)}`}
                    aria-label="Giá đề nghị"
                    className="h-11 w-full rounded-xl border border-line bg-surface pl-4 pr-10 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10"
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">đ</span>
                </div>
                <p className={cn('mt-1 text-xs', offerInvalid ? 'text-rose-600' : 'text-slate-500')}>
                  {offerInvalid ? 'Giá đề nghị phải từ 1.000 đ và thấp hơn giá đăng.' : 'Người bán có thể đồng ý, từ chối hoặc trả giá lại.'}
                </p>
              </div>
            )}
          </div>
        )}

        {canShip && (
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-700">Nhận hàng bằng cách nào?</p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Cách nhận hàng">
              {(
                [
                  { value: 'MEETUP', icon: Handshake, title: 'Gặp trực tiếp', hint: 'Hẹn ở trường, xem đồ rồi trả' },
                  { value: 'SHIPPING', icon: Truck, title: 'Giao qua ship', hint: isGift ? 'Miễn phí món đồ, phí ship trả khi nhận' : 'Trả online trước, phí ship trả khi nhận' },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={delivery === option.value}
                  onClick={() => setDelivery(option.value)}
                  className={cn(
                    'flex items-start gap-2 rounded-xl border-2 p-3 text-left transition',
                    delivery === option.value ? 'border-brand-500 bg-brand-50/60' : 'border-line hover:border-slate-300',
                  )}
                >
                  <option.icon size={18} className="mt-0.5 shrink-0 text-brand-600" />
                  <span>
                    <span className="block text-sm font-semibold">{option.title}</span>
                    <span className="block text-xs text-slate-500">{option.hint}</span>
                  </span>
                </button>
              ))}
            </div>
            {shipping && (
              <TextArea
                label="Người nhận, số điện thoại và địa chỉ"
                rows={2}
                maxLength={500}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Nguyễn Văn A, 0901 234 567, 227 Nguyễn Văn Cừ, P.4, Q.5, TP.HCM"
              />
            )}
            {shipping && isGift && (
              <p className="text-xs text-slate-500">
                Không phải trả gì qua CampusFlow. Khi người đăng chấp nhận, họ gửi hàng trong 3 ngày; phí ship bạn trả cho shipper khi nhận.
                Địa chỉ chỉ người đăng của giao dịch này thấy.
              </p>
            )}
            {shipping && isSale && (
              <p className="text-xs text-slate-500">
                Khi người bán chấp nhận, bạn có 24 giờ để thanh toán giá món đồ online; CampusFlow giữ tiền đến khi bạn nhận hàng.
                Phí ship bạn trả cho shipper khi nhận. Địa chỉ chỉ người bán của giao dịch này thấy.
              </p>
            )}
          </div>
        )}

        <TextArea
          label={isExchange && offeredId === null ? 'Lời nhắn: bạn muốn đổi bằng món gì?' : 'Lời nhắn cho người đăng'}
          rows={4}
          maxLength={1000}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={PLACEHOLDERS[item.itemType]}
        />
        {send.isError && <ErrorBox message={errorMessage(send.error)} />}
        {!shipping && <p className="text-xs text-slate-500">Khi người đăng chấp nhận, hai bạn sẽ thấy thông tin liên hệ của nhau để hẹn gặp.</p>}
        {isSale && item.prepaidOnly && !shipping && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
            Người bán chỉ nhận người thanh toán trước: khi được chấp nhận, bạn cần thanh toán online trong 24 giờ (CampusFlow giữ tiền
            đến khi bạn nhận đồ). Quá hạn, giao dịch tự hủy và tính là một lần bùng hàng.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button loading={send.isPending} disabled={(isExchange && offeredId === null && message.trim().length < 5) || offerInvalid || (haggle && isSale && !offerPrice) || addressInvalid} onClick={() => send.mutate()}>
            Gửi yêu cầu
          </Button>
        </div>
      </div>
    </Modal>
  )
}
