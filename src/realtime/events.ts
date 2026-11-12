import type { ChatMessage, SupportMessage } from '../api/types'

type Listener = (message: ChatMessage) => void

const chatListeners = new Set<Listener>()

/** Lets an open chat window receive pushed messages without refetching. Returns the unsubscribe function. */
export function onChatMessage(listener: Listener): () => void {
  chatListeners.add(listener)
  return () => {
    chatListeners.delete(listener)
  }
}

export function emitChatMessage(message: ChatMessage) {
  chatListeners.forEach((listener) => listener(message))
}

const supportListeners = new Set<(message: SupportMessage) => void>()

/** Same as onChatMessage, for support tickets (students and staff both receive them). */
export function onSupportMessage(listener: (message: SupportMessage) => void): () => void {
  supportListeners.add(listener)
  return () => {
    supportListeners.delete(listener)
  }
}

export function emitSupportMessage(message: SupportMessage) {
  supportListeners.forEach((listener) => listener(message))
}
