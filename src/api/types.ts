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
  /** Last time the listing was posted, bumped or shown again. */
  bumpedAt: string
  viewCount: number
  /** Only filled in when loading one item's page. */
  favoriteCount: number | null
}

export interface Evidence {
  id: number
  party: 'BUYER' | 'SELLER' | 'REPORTER'
  uploadedById: number
  uploadedByName: string
  url: string
  type: AttachmentType
  /** Hex SHA-256 of the file as uploaded. */
  sha256: string
  sizeBytes: number
  caption: string | null
  /** Server time of the upload. */
  createdAt: string
  /** Deal evidence only: uploaded before the complaint was opened. */
  beforeDispute: boolean | null
}

export type DisputeReason = 'COUNTERFEIT' | 'NOT_AS_DESCRIBED' | 'DAMAGED' | 'MISSING_PARTS' | 'OTHER'
export type DisputeStatus = 'OPEN' | 'RESOLVED_FOR_BUYER' | 'RESOLVED_FOR_SELLER'

export interface Dispute {
  id: number
  exchangeRequestId: number
  item: ItemSummary
  buyer: UserSummary
  seller: UserSummary
  reason: DisputeReason
  description: string
  status: DisputeStatus
  sellerResponse: string | null
  sellerRespondedAt: string | null
  resolutionNote: string | null
  resolvedAt: string | null
  createdAt: string
  completedAt: string | null
  evidence: Evidence[]
}

/** One message of the buyer-seller chat about a disputed deal, read-only for staff. */
export interface DealChatMessage {
  id: number
  party: 'BUYER' | 'SELLER'
  senderName: string
  content: string
  attachmentUrl: string | null
  attachmentType: 'IMAGE' | 'VIDEO' | null
  createdAt: string
}

/** Work waiting for the moderation team. */
export interface StaffInbox {
  openReports: number
  openDisputes: number
  ticketsAwaitingReply: number
}

/** One turn of the chat with "Trợ lý CampusFlow"; the web app keeps the history. */
export interface AssistantTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface AssistantReply {
  /** Listings are written as #id in the text. */
  reply: string
  items: ItemSummary[]
  suggestStaff: boolean
}

export interface MeetupSpot {
  id: number
  universityId: number
  universityShortName: string
  name: string
  description: string | null
}

export interface Meetup {
  id: number
  exchangeRequestId: number
  spot: MeetupSpot | null
  customPlace: string | null
  /** The spot name or the free-text place. */
  place: string
  meetAt: string
  proposedBy: 'REQUESTER' | 'OWNER'
  proposedByMe: boolean
  status: 'PROPOSED' | 'CONFIRMED'
  updatedAt: string
}

export interface UrgentRequest {
  id: number
  user: UserSummary
  content: string
  /** Campus spot name, if one was chosen. */
  place: string | null
  placeNote: string | null
  status: 'OPEN' | 'RESOLVED' | 'CANCELLED'
  expired: boolean
  expiresAt: string
  createdAt: string
  responseCount: number
  mine: boolean
  helper: UserSummary | null
  /** All offers for the requester; only your own for anyone else. */
  responses: { id: number; user: UserSummary; message: string; createdAt: string }[]
  /** The other person's contact once a helper was chosen (requester and helper only). */
  contact: { fullName: string; email: string; phoneNumber: string | null } | null
}

export interface AiSuggestion {
  /** Null when the suggested category is not one of ours. */
  categoryId: number | null
  categoryName: string | null
  condition: ItemCondition | null
  title: string
  description: string
}

export interface Badge {
  code: string
  pinOrder: number | null
  conditions: { label: string; value: number; target: number }[]
  name: string
  description: string
  earned: boolean
  progress: number
  target: number
}

export interface PriceSuggestion {
  /** COMPLETED: real sale prices only; MIXED: open listings added because sales are few; NONE: not enough data. */
  basis: 'COMPLETED' | 'MIXED' | 'NONE'
  sameCondition: boolean
  completedCount: number
  listedCount: number
  min: number | null
  p25: number | null
  median: number | null
  p75: number | null
  max: number | null
}

export interface UserStats {
  listingsByStatus: { available: number; inTransaction: number; completed: number; hidden: number; removed: number }
  totalViews: number
  totalFavorites: number
  exchangesAsOwner: number
  exchangesAsRequester: number
  reputationScore: number | null
  reviewCount: number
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

export interface ItemInput {
  categoryId: number
  title: string
  description: string
  itemType: ItemType
  price: number | null
  exchangePreference: string | null
  condition: ItemCondition
  location: string | null
}

export interface PublicProfile {
  id: number
  fullName: string
  avatarUrl: string | null
  university: string | null
  reputationScore: number | null
  reviewCount: number
  verified: boolean
  joinedAt: string
  followerCount: number
  coverUrl: string | null
  bio: string | null
  verifiedDeals: number
  giftsGiven: number
  acceptsDirectChat: boolean
}

export type ExchangeStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED'

export interface ExchangeRequest {
  id: number
  status: ExchangeStatus
  message: string | null
  item: ItemSummary
  offeredItem: ItemSummary | null
  requester: UserSummary
  owner: UserSummary
  /** Only shared once the request is accepted. */
  counterpartContact: { fullName: string; email: string; phoneNumber: string | null } | null
  handoverVerified: boolean
  /** The price proposal on the table (SALE negotiation), and who made it. */
  offerPrice: number | null
  offerBy: 'REQUESTER' | 'OWNER' | null
  /** Fixed when the deal is accepted. */
  agreedPrice: number | null
  /** When the deal was completed; complaints are possible for 3 days after it. */
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface PriceOffer {
  amount: number
  byOwner: boolean
  createdAt: string
}

export type PaymentStatus = 'PENDING' | 'PAID' | 'SETTLED' | 'REFUNDED' | 'FAILED' | 'EXPIRED'

export type EscrowState = 'CREATED' | 'REPORTED' | 'CANCEL_REVIEW' | 'DECLINED' | 'HELD' | 'DELIVERED' | 'REVIEW' | 'WAITING' | 'FROZEN' | 'RELEASED' | 'REFUNDED' | 'EXPIRED'
export interface EscrowInfo {
  state: EscrowState
  reportedAt: string | null
  deliveredAt: string | null
  releaseAt: string | null
  note: string | null
}

export interface Payment {
  escrow?: EscrowInfo | null
  id: number
  exchangeRequestId: number
  itemId: number
  itemTitle: string
  amount: number
  provider: 'MOCK'
  status: PaymentStatus
  txnRef: string
  /** True when the viewer is the buyer. */
  payer: boolean
  payerName: string
  payeeName: string
  /** Where the buyer finishes paying; only while pending. */
  checkoutUrl: string | null
  createdAt: string
  expiresAt: string
  paidAt: string | null
  closedAt: string | null
}

export interface HandoverCode {
  code: string
  qrPayload: string
  /** PNG data URL. */
  qrImage: string
  expiresAt: string
}

export interface Review {
  id: number
  rating: number
  comment: string | null
  reviewer: UserSummary
  exchangeRequestId: number
  itemTitle: string
  reply: string | null
  repliedAt: string | null
  createdAt: string
}

export type WantedStatus = 'ACTIVE' | 'FULFILLED' | 'CLOSED'

export interface WantedPost {
  id: number
  title: string
  keywords: string
  description: string | null
  category: Category | null
  maxPrice: number | null
  sameUniversityOnly: boolean
  status: WantedStatus
  expiresAt: string
  user: UserSummary
  images: WantedImage[]
  createdAt: string
}

export interface WantedImage {
  id: number
  url: string
  thumbnailUrl: string | null
}

export interface WantedPostInput {
  title: string
  keywords: string
  description: string | null
  categoryId: number | null
  maxPrice: number | null
  sameUniversityOnly: boolean
}

export interface Conversation {
  id: number
  item: { id: number; title: string; thumbnailUrl: string | null; status: ItemStatus } | null
  counterpart: UserSummary
  /** True when the viewer started the chat (is interested in the item). */
  buyer: boolean
  lastMessagePreview: string | null
  lastMessageAt: string | null
  unreadCount: number
  createdAt: string
}

export type AttachmentType = 'IMAGE' | 'VIDEO'

export interface ChatMessage {
  id: number
  conversationId: number
  senderId: number
  /** May be empty when the message is only a photo or video. */
  content: string
  attachmentUrl: string | null
  attachmentType: AttachmentType | null
  createdAt: string
  /** Scam patterns found in the text, shown to the reader: SUSPICIOUS_WORDS, EXTERNAL_LINK. */
  warnings: string[]
}

export interface CounterpartSafety {
  newAccount: boolean
  joinedAt: string
  verifiedDeals: number
  reviewCount: number
  reputationScore: number | null
}

export interface AppNotification {
  id: number
  type: string
  title: string
  message: string
  actor: UserSummary | null
  itemId: number | null
  exchangeRequestId: number | null
  supportTicketId: number | null
  read: boolean
  createdAt: string
}

export type ReportTargetType = 'ITEM' | 'USER' | 'REVIEW' | 'COMMENT'
export type ReportReason = 'SCAM' | 'PROHIBITED_ITEM' | 'INAPPROPRIATE' | 'SPAM' | 'HARASSMENT' | 'COUNTERFEIT' | 'OTHER'
export type ReportStatus = 'OPEN' | 'RESOLVED' | 'DISMISSED'
export type ModerationAction = 'NONE' | 'REMOVE_ITEM' | 'BAN_USER' | 'HIDE_REVIEW' | 'HIDE_COMMENT'

export interface ReportDetail {
  id: number
  targetType: ReportTargetType
  targetItemId: number | null
  targetItemTitle: string | null
  targetReviewId: number | null
  targetReviewRating: number | null
  targetReviewComment: string | null
  targetCommentId: number | null
  targetCommentContent: string | null
  targetUser: UserSummary | null
  /** Null for reports the keyword filter filed by itself. */
  reporter: UserSummary | null
  automatic: boolean
  reason: ReportReason
  details: string | null
  status: ReportStatus
  action: ModerationAction | null
  resolutionNote: string | null
  handledBy: UserSummary | null
  handledAt: string | null
  createdAt: string
}

export type KeywordAction = 'BLOCK' | 'FLAG'

export interface BannedKeyword {
  id: number
  phrase: string
  action: KeywordAction
  reason: ReportReason
  createdAt: string
}

export interface AdminUser {
  id: number
  email: string
  fullName: string
  university: string | null
  verified: boolean
  active: boolean
  bannedAt: string | null
  banReason: string | null
  roles: string[]
  reputationScore: number | null
  reviewCount: number
  createdAt: string
}

export interface AdminStats {
  totals: { users: number; verifiedUsers: number; bannedUsers: number; openReports: number; completedExchangesLast7Days: number }
  itemsByStatus: Record<string, number>
  exchangesByStatus: Record<string, number>
  last30Days: { date: string; newUsers: number; newItems: number; completedExchanges: number }[]
  topCategories: { name: string; count: number }[]
  topUniversities: { name: string; count: number }[]
  topViewedItems: { name: string; count: number }[]
}

export interface AuditLog {
  id: number
  actor: UserSummary | null
  action: string
  targetType: string
  targetId: number | null
  details: string | null
  createdAt: string
}

export interface SupportTicket {
  id: number
  subject: string
  status: 'OPEN' | 'CLOSED'
  openedByStaff: boolean
  relatedReportId: number | null
  /** Set when the conversation is about a deal complaint (one per side). */
  relatedDisputeId: number | null
  user: UserSummary
  unreadCount: number
  lastMessageAt: string | null
  createdAt: string
  closedAt: string | null
}

export interface SupportMessage {
  id: number
  ticketId: number
  fromStaff: boolean
  senderId: number | null
  senderName: string
  content: string
  attachmentUrl: string | null
  attachmentType: AttachmentType | null
  createdAt: string
}
