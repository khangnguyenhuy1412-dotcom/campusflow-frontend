import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarCheck, CalendarClock, MapPin } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { meetupsApi } from '../api/endpoints'
import type { ExchangeRequest } from '../api/types'
import { errorMessage } from '../lib/errors'
import { Badge, Button, Card, Field, Select } from './ui'

const CUSTOM = 'custom'

/** "2026-11-27T15:30" for a datetime-local input, in the browser's time zone. */
function localInputValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function formatMeetup(iso: string): string {
  return new Date(iso).toLocaleString('vi-VN', { weekday: 'long', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })
}

/**
 * Where and when to meet for an accepted deal: shows the current plan, lets the other side confirm
 * it, and lets either side propose a different place or time (from the campus spots or free text).
 */
export function MeetupPanel({ request }: { request: ExchangeRequest }) {
  const queryClient = useQueryClient()
  const meetup = useQuery({ queryKey: ['meetup', request.id], queryFn: async () => (await meetupsApi.get(request.id)) ?? null })
  const spots = useQuery({ queryKey: ['meetup-spots', request.id], queryFn: () => meetupsApi.spots(request.id), staleTime: 10 * 60_000 })
  const [editing, setEditing] = useState(false)
  const [place, setPlace] = useState('')
  const [customPlace, setCustomPlace] = useState('')
  // Default: tomorrow at noon, a sensible time to meet on campus
  const [when, setWhen] = useState(() => {
    const tomorrowNoon = new Date(Date.now() + 24 * 3600_000)
    tomorrowNoon.setHours(12, 0, 0, 0)
    return localInputValue(tomorrowNoon)
  })
  // Earliest allowed time (the server enforces 15 minutes ahead); fixed when the panel opens
  const [minWhen] = useState(() => localInputValue(new Date(Date.now() + 15 * 60_000)))

  const refresh = (message: string) => {
    void queryClient.invalidateQueries({ queryKey: ['meetup', request.id] })
    setEditing(false)
    toast.success(message)
  }
  const propose = useMutation({
    mutationFn: () =>
      meetupsApi.propose(request.id, {
        spotId: place && place !== CUSTOM ? Number(place) : null,
        customPlace: place === CUSTOM ? customPlace.trim() : null,
        meetAt: new Date(when).toISOString(),
      }),
    onSuccess: () => refresh('Đã gửi đề xuất lịch hẹn, chờ bên kia xác nhận'),
    onError: (error) => toast.error(errorMessage(error)),
  })
  const confirm = useMutation({
    mutationFn: () => meetupsApi.confirm(request.id),
    onSuccess: () => refresh('Đã xác nhận lịch hẹn. Bạn sẽ được nhắc khoảng 1 giờ trước giờ gặp.'),
    onError: (error) => toast.error(errorMessage(error)),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!place || (place === CUSTOM && !customPlace.trim())) {
      toast.error('Chọn điểm hẹn hoặc nhập địa điểm')
      return
    }
    propose.mutate()
  }

  if (meetup.isPending) return null
  const current = meetup.data
  const showForm = editing || !current

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
          <CalendarClock size={20} />
        </span>
        <div className="min-w-0 flex-1 basis-52">
          <p className="font-semibold">Lịch hẹn bàn giao</p>
          <p className="text-sm text-slate-500">Chọn nơi công cộng trong trường, gặp đúng giờ, kiểm tra đồ rồi xác nhận bàn giao.</p>
        </div>
        {current && (
          <Badge tone={current.status === 'CONFIRMED' ? 'emerald' : 'amber'}>
            {current.status === 'CONFIRMED' ? 'Đã xác nhận' : current.proposedByMe ? 'Chờ bên kia xác nhận' : 'Chờ bạn xác nhận'}
          </Badge>
        )}
      </div>

      {current && !editing && (
        <div className="rounded-2xl bg-mist p-4 text-sm">
          <p className="flex items-center gap-2 font-medium text-slate-800">
            <MapPin size={16} className="text-slate-400" /> {current.place}
          </p>
          {current.spot?.description && <p className="ml-6 text-xs text-slate-500">{current.spot.description}</p>}
          <p className="mt-1 flex items-center gap-2 capitalize text-slate-700">
            <CalendarCheck size={16} className="text-slate-400" /> {formatMeetup(current.meetAt)}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {current.status === 'PROPOSED' && !current.proposedByMe && (
              <Button size="sm" loading={confirm.isPending} onClick={() => confirm.mutate()}>
                Đồng ý lịch này
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
              Đề xuất giờ / chỗ khác
            </Button>
          </div>
        </div>
      )}

      {showForm && (
        <form onSubmit={submit} className="space-y-3">
          <Select label="Điểm hẹn" value={place} onChange={(event) => setPlace(event.target.value)}>
            <option value="">Chọn điểm hẹn</option>
            {spots.data?.map((spot) => (
              <option key={spot.id} value={spot.id}>
                {spot.universityShortName} · {spot.name}
              </option>
            ))}
            <option value={CUSTOM}>Địa điểm khác…</option>
          </Select>
          {place === CUSTOM && <Field label="Địa điểm" maxLength={200} placeholder="VD: Quán cà phê trước cổng phụ" value={customPlace} onChange={(event) => setCustomPlace(event.target.value)} />}
          <Field label="Thời gian" type="datetime-local" value={when} min={minWhen} onChange={(event) => setWhen(event.target.value)} />
          <div className="flex justify-end gap-2">
            {current && (
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Hủy
              </Button>
            )}
            <Button type="submit" loading={propose.isPending}>
              Gửi đề xuất
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}
