/** Pages open "Trợ lý CampusFlow" with a question (e.g. "Hỏi AI về món này") through this window event. */
export const STUDENT_ASSISTANT_EVENT = 'cf-student-assistant'

export function askAssistant(question: string) {
  window.dispatchEvent(new CustomEvent<string>(STUDENT_ASSISTANT_EVENT, { detail: question }))
}

/** The listing or deal behind the current page, so questions need no ids. */
export function assistantContextFromPath(pathname: string): { itemId?: number; exchangeId?: number } {
  const item = /^\/items\/(\d+)$/.exec(pathname)
  if (item) return { itemId: Number(item[1]) }
  const deal = /^\/exchanges\/(\d+)$/.exec(pathname)
  if (deal) return { exchangeId: Number(deal[1]) }
  return {}
}
