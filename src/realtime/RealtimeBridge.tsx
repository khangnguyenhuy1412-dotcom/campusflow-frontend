import { Client } from '@stomp/stompjs'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { toast } from 'sonner'
import { API_BASE_URL } from '../api/client'
import type { AppNotification, ChatMessage, SupportMessage, UrgentRequest } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { isStaff } from '../lib/moderation'
import { tokenStore } from '../auth/tokenStore'
import { emitChatMessage, emitSupportMessage } from './events'

function socketUrl(): string {
  const base = API_BASE_URL || window.location.origin
  return `${base.replace(/^http/, 'ws')}/ws`
}

/**
 * Keeps one STOMP connection open while logged in. Pushed messages and notifications refresh
 * the matching queries, so badges and lists update without polling.
 */
export function RealtimeBridge() {
  const { status, user } = useAuth()
  const queryClient = useQueryClient()
  const userId = user?.id
  const staff = isStaff(user?.roles)

  useEffect(() => {
    if (status !== 'authenticated' || !userId) return
    const client = new Client({
      brokerURL: socketUrl(),
      reconnectDelay: 5000,
      // Read the token at every (re)connect: it rotates every 15 minutes
      beforeConnect: (stomp) => {
        stomp.connectHeaders = { Authorization: `Bearer ${tokenStore.getAccessToken() ?? ''}` }
      },
      onConnect: () => {
        client.subscribe('/user/queue/messages', (frame) => {
          const message = JSON.parse(frame.body) as ChatMessage
          emitChatMessage(message)
          queryClient.invalidateQueries({ queryKey: ['conversations'] })
          queryClient.invalidateQueries({ queryKey: ['chat-unread'] })
        })
        client.subscribe('/user/queue/support', (frame) => {
          const message = JSON.parse(frame.body) as SupportMessage
          emitSupportMessage(message)
          queryClient.invalidateQueries({ queryKey: ['support'] })
          if (staff && !message.fromStaff) {
            // A student wrote to the team: refresh the counters and say so unless that thread is open
            queryClient.invalidateQueries({ queryKey: ['moderation', 'inbox'] })
            queryClient.invalidateQueries({ queryKey: ['dispute-tickets'] })
            if (!window.location.pathname.startsWith(`/admin/support/${message.ticketId}`)) {
              toast('💬 Tin nhắn hỗ trợ mới', {
                description: message.content || 'Ảnh / video đính kèm',
                action: { label: 'Mở', onClick: () => window.location.assign(`/admin/support/${message.ticketId}`) },
              })
            }
          }
        })
        if (staff) {
          // New complaints and reports for the moderation team
          client.subscribe('/user/queue/staff', (frame) => {
            const alert = JSON.parse(frame.body) as { kind: 'DISPUTE' | 'REPORT' | 'RETURN'; id: number; title: string }
            const dispute = alert.kind === 'DISPUTE'
            const itemReturn = alert.kind === 'RETURN'
            toast(itemReturn ? '↩️ Người bán báo hàng trả về không đúng' : dispute ? '⚠️ Khiếu nại giao dịch mới' : '🚩 Báo cáo vi phạm mới', {
              description: dispute || itemReturn ? alert.title : undefined,
              action: {
                label: 'Xem',
                onClick: () =>
                  window.location.assign(itemReturn ? `/admin/returns?open=${alert.id}` : dispute ? `/admin/disputes?open=${alert.id}` : '/admin/reports'),
              },
              duration: 10_000,
            })
            queryClient.invalidateQueries({ queryKey: ['moderation'] })
            queryClient.invalidateQueries({ queryKey: ['disputes'] })
          })
        }
        // A student of the same university needs help right now
        client.subscribe('/user/queue/urgent', (frame) => {
          const request = JSON.parse(frame.body) as UrgentRequest
          toast(`⚡ ${request.user.fullName} cần gấp`, {
            description: request.content,
            action: { label: 'Xem', onClick: () => window.location.assign('/urgent') },
            duration: 10_000,
          })
          queryClient.invalidateQueries({ queryKey: ['urgent', 'board'] })
        })
        client.subscribe('/user/queue/notifications', (frame) => {
          const notification = JSON.parse(frame.body) as AppNotification
          toast(notification.title, { description: notification.message })
          queryClient.invalidateQueries({ queryKey: ['notifications'] })
          queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
          if (notification.exchangeRequestId) queryClient.invalidateQueries({ queryKey: ['exchanges'] })
        })
      },
    })
    client.activate()
    return () => {
      void client.deactivate()
    }
  }, [status, userId, staff, queryClient])

  return null
}
