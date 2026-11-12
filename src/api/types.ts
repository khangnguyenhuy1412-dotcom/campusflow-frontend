// Types mirroring the backend DTOs (see the backend README / Swagger). Keep in sync with the API.

export type ItemType = 'GIVEAWAY' | 'EXCHANGE' | 'SALE'
export type ItemCondition = 'NEW' | 'LIKE_NEW' | 'USED' | 'ACCEPTABLE'
export type ItemStatus = 'AVAILABLE' | 'IN_TRANSACTION' | 'COMPLETED' | 'HIDDEN' | 'REMOVED' | 'DELETED'
export type ItemSort = 'NEWEST' | 'OLDEST' | 'PRICE_ASC' | 'PRICE_DESC'

export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}

/** RFC 9457 Problem Details returned by the backend for every error. */
export interface Problem {
  status: number
  title?: string
  detail?: string
  errors?: Record<string, string>
}

export interface UserSummary {
  id: number
  fullName: string
  avatarUrl: string | null
  university: string | null
  reputationScore: number | null
  reviewCount: number
  verified: boolean
}

export interface CurrentUser {
  id: number
  email: string
  fullName: string
  studentId: string | null
  university: string | null
  phoneNumber: string | null
  avatarUrl: string | null
  reputationScore: number | null
  reviewCount: number
  verified: boolean
  emailNotifications: boolean
  roles: string[]
  createdAt: string
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  user: CurrentUser
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string | null
  iconUrl: string | null
}

export interface University {
  id: number
  name: string
  shortName: string
  emailDomain: string
}

export interface ItemImage {
  id: number
  url: string
  thumbnailUrl: string | null
  primary: boolean
  sortOrder: number
}

export interface ItemSummary {
  id: number
  title: string
  itemType: ItemType
  price: number
  condition: ItemCondition
  status: ItemStatus
  location: string | null
  thumbnailUrl: string | null
  category: Category
  owner: UserSummary
  createdAt: string
}

export interface ItemDetail extends Omit<ItemSummary, 'thumbnailUrl'> {
  description: string
  exchangePreference: string | null
  images: ItemImage[]
  updatedAt: string
}

export type CommentState = 'VISIBLE' | 'DELETED' | 'HIDDEN'

export interface ItemComment {
  id: number
  parentId: number | null
  state: CommentState
  content: string | null
  author: UserSummary | null
  seller: boolean
  createdAt: string
  replies: ItemComment[]
}

export interface ItemSearchParams {
  keyword?: string
  categoryId?: number
  type?: ItemType
  condition?: ItemCondition
  minPrice?: number
  maxPrice?: number
  sort?: ItemSort
  sameUniversity?: boolean
  page?: number
  size?: number
}
