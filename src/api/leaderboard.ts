import { api } from './client'

export type Board = 'ACTIVE' | 'COMMUNITY' | 'TRADING'
export type Period = 'WEEK' | 'MONTH'
export type TitleCode = 'WEEKLY_STAR' | 'TOP_TEN' | 'COMMUNITY_AMBASSADOR' | 'TOP_TRADER' | 'THREE_WEEKS'
export type Award = { code: TitleCode; weekStart: string }
export type RankingFilters = { board: Board; period: Period; universityId?: number; limit: 10 | 50 }

export interface RankingEntry {
  userId: number
  fullName: string
  avatarUrl: string | null
  university: string | null
  rank: number
  change: number
  newcomer: boolean
  score: number
  recipients: number | null
  frame?: string | null
}

export interface Rankings {
  start: string
  end: string
  refreshedAt: string | null
  total: number
  entries: RankingEntry[]
  me: RankingEntry | null
}

export const leaderboardApi = {
  board: (query: RankingFilters, signedIn: boolean) => api<Rankings>('/api/leaderboard', { query, auth: signedIn }),
  titles: (userId: number) => api<Award[]>('/api/leaderboard/titles', { query: { userId }, auth: false }),
}
