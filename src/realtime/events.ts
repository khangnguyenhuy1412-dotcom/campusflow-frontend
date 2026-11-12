import type { ChatMessage } from '../api/types'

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
