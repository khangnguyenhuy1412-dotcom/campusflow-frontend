import { useMutation } from '@tanstack/react-query'
import { Copy, MapPin, PackageCheck, Truck } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { exchangesApi } from '../api/endpoints'
import type { ExchangeRequest } from '../api/types'
import { errorMessage } from '../lib/errors'
import { CARRIERS } from '../lib/returns'
import { formatDateTime, formatPrice } from '../lib/format'
import { Button, Card, Field, Select } from './ui'

/** Carriers students use most; "Khác" lets the seller type any other. */

/** After paying, a shipping seller has this long to ship before the deal is cancelled and the buyer refunded. */
const SHIP_WINDOW_MS = 3 * 24 * 60 * 60 * 1000
/** After shipping, the buyer has this long to confirm or report a problem. */
const SHIPPING_CONFIRM_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

function plus(iso: string, ms: number): string {
  return new Date(new Date(iso).getTime() + ms).toISOString()
}

/**
 * Shipping deals: the buyer's address, the shipping fee (set by the seller), then the carrier and
 * the waybill number the seller enters by hand once the parcel left.
 */
export function ShippingPanel({
  request,
  isOwner,
  onUpdate,
}: {
  request: ExchangeRequest
  isOwner: boolean
  onUpdate: (updated: ExchangeRequest) => void
}) {
  const open = request.status === 'ACCEPTED'
  // A gift has nothing to pay: the giver ships as soon as the request is accepted
  const isGift = request.item.itemType !== 'SALE'
  const shipFrom = isGift ? request.acceptedAt : request.paidAt
  return (
    <Card className="space-y-4">
      <h2 className="flex items-center gap-2 font-semibold">
        <Truck size={18} className="text-brand-600" /> Giao hàng qua ship
      </h2>

      {request.shippingAddress && (
        <div className="flex items-start gap-2 rounded-xl bg-mist p-3 text-sm">
          <MapPin size={16} className="mt-0.5 shrink-0 text-brand-600" />
          <p className="min-w-0 flex-1 whitespace-pre-line">{request.shippingAddress}</p>
          {isOwner && (
            <button
              type="button"
              aria-label="Sao chép địa chỉ"
              className="text-slate-400 hover:text-brand-600"
              onClick={() => {
                void navigator.clipboard.writeText(request.shippingAddress ?? '')
                toast.success('Đã sao chép địa chỉ')
              }}
            >
              <Copy size={16} />
            </button>
          )}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-slate-500">Thanh toán qua CampusFlow</dt>
          <dd className="font-semibold text-brand-700">{isGift ? 'Không (đồ cho tặng)' : request.amountDue === null ? '—' : formatPrice(request.amountDue)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Phí ship</dt>
          <dd className="font-semibold">Người nhận trả cho shipper</dd>
        </div>
      </dl>

      {request.shippedAt ? (
        <ShippedInfo request={request} isOwner={isOwner} />
      ) : !open ? null : isOwner ? (
        shipFrom ? (
          <ShipForm request={request} shipFrom={shipFrom} isGift={isGift} onUpdate={onUpdate} />
        ) : (
          <p className="text-sm text-slate-600">
            Chờ người mua thanh toán rồi mới gửi hàng. Khi gửi, chọn hình thức người nhận trả phí ship (thu phí khi giao).
          </p>
        )
      ) : (
        <p className="text-sm text-slate-600">
          {shipFrom
            ? `Người gửi cần gửi hàng trước ${formatDateTime(plus(shipFrom, SHIP_WINDOW_MS))}; quá hạn, giao dịch tự hủy${isGift ? '' : ' và bạn được hoàn tiền'}.`
            : 'Thanh toán ở trên để người bán gửi hàng.'}
        </p>
      )}
    </Card>
  )
}

function ShippedInfo({ request, isOwner }: { request: ExchangeRequest; isOwner: boolean }) {
  const deadline = request.status === 'ACCEPTED' && !request.receiverObjected && request.shippedAt ? plus(request.shippedAt, SHIPPING_CONFIRM_WINDOW_MS) : null
  return (
    <div className="space-y-2 rounded-xl border border-line p-3 text-sm">
      <p className="flex items-center gap-2 font-medium">
        <PackageCheck size={16} className="text-emerald-600" /> Đã gửi lúc {formatDateTime(request.shippedAt ?? '')}
      </p>
      <p>
        {request.shippingCarrier} · Mã vận đơn{' '}
        <button
          type="button"
          className="font-mono font-semibold text-brand-700 hover:underline"
          onClick={() => {
            void navigator.clipboard.writeText(request.trackingCode ?? '')
            toast.success('Đã sao chép mã vận đơn')
          }}
        >
          {request.trackingCode}
        </button>
      </p>
      {deadline && (
        <p className="text-slate-500">
          {isOwner
            ? `Người mua có đến ${formatDateTime(deadline)} để xác nhận; không phản hồi thì giao dịch tự hoàn tất.`
            : `Nhận hàng, kiểm tra rồi bấm "Nhận hàng". Không phản hồi đến ${formatDateTime(deadline)} thì giao dịch tự hoàn tất.`}
        </p>
      )}
    </div>
  )
}

function ShipForm({
  request,
  shipFrom,
  isGift,
  onUpdate,
}: {
  request: ExchangeRequest
  shipFrom: string
  isGift: boolean
  onUpdate: (updated: ExchangeRequest) => void
}) {
  const [carrier, setCarrier] = useState(CARRIERS[0])
  const [otherCarrier, setOtherCarrier] = useState('')
  const [tracking, setTracking] = useState('')
  const carrierName = carrier === 'Khác' ? otherCarrier.trim() : carrier
  const code = tracking.trim()
  const codeInvalid = code.length > 0 && !/^[A-Za-z0-9._-]{4,60}$/.test(code)
  const ship = useMutation({
    mutationFn: () => exchangesApi.markShipped(request.id, carrierName, code),
    onSuccess: (updated) => {
      toast.success('Đã báo gửi hàng. Người mua sẽ nhận được mã vận đơn.')
      onUpdate(updated)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        {isGift ? 'Đồ cho tặng, không cần chờ thanh toán.' : 'Người mua đã thanh toán.'} Gửi hàng trước {formatDateTime(plus(shipFrom, SHIP_WINDOW_MS))} rồi
        nhập mã vận đơn (chọn người nhận trả phí ship).
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Select value={carrier} onChange={(event) => setCarrier(event.target.value)} aria-label="Đơn vị vận chuyển">
          {[...CARRIERS, 'Khác'].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </Select>
        {carrier === 'Khác' && (
          <Field value={otherCarrier} maxLength={60} onChange={(event) => setOtherCarrier(event.target.value)} placeholder="Tên đơn vị vận chuyển" aria-label="Tên đơn vị vận chuyển" />
        )}
        <Field
          value={tracking}
          maxLength={60}
          onChange={(event) => setTracking(event.target.value)}
          placeholder="Mã vận đơn, ví dụ GHN8AB12CD"
          aria-label="Mã vận đơn"
          error={codeInvalid ? 'Chỉ gồm chữ, số, dấu chấm, gạch ngang hoặc gạch dưới' : undefined}
          className={carrier === 'Khác' ? 'sm:col-span-2' : undefined}
        />
      </div>
      <Button
        className="w-full"
        loading={ship.isPending}
        disabled={!carrierName || code.length < 4 || codeInvalid}
        onClick={() => window.confirm(`Xác nhận đã gửi hàng qua ${carrierName}, mã ${code}?`) && ship.mutate()}
      >
        <Truck size={16} /> Đã gửi hàng
      </Button>
    </div>
  )
}
