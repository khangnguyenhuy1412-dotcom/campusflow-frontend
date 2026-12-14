import type { StaffAssistantContext } from '../api/types'

/** Pages ask the staff assistant about what they show (a deal, a complaint) through this window event. */
export const STAFF_ASSISTANT_EVENT = 'cf-staff-assistant'

export interface StaffAssistantRequest {
  context: StaffAssistantContext
  /** A question to ask right away, e.g. "Tóm tắt vụ này". */
  question?: string
  /** Shown above the chat so the moderator knows what the assistant is looking at. */
  label: string
}

export function askStaffAssistant(request: StaffAssistantRequest) {
  window.dispatchEvent(new CustomEvent<StaffAssistantRequest>(STAFF_ASSISTANT_EVENT, { detail: request }))
}

/** The case behind the current admin page, so questions need no ids. */
export function contextFromPath(pathname: string): { context: StaffAssistantContext; label: string } | null {
  const ticket = /^\/admin\/support\/(\d+)/.exec(pathname)
  if (ticket) return { context: { ticketId: Number(ticket[1]) }, label: `hội thoại #${ticket[1]}` }
  const user = /^\/users\/(\d+)/.exec(pathname)
  if (user) return { context: { userId: Number(user[1]) }, label: `người dùng #${user[1]}` }
  return null
}
