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
  /** SALE listings the seller can send by courier; the receiver pays the courier on delivery. */
  shippingAvailable: boolean
  thumbnailUrl: string | null
  category: Category
  owner: UserSummary
  createdAt: string
}

export interface ItemDetail extends Omit<ItemSummary, 'thumbnailUrl'> {
  description: string
  /** The seller only accepts buyers who pay online (held by CampusFlow) before meeting. */
  prepaidOnly: boolean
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
  /** Returns the seller disputed, waiting in the returns queue. */
  openReturnDisputes: number
  ticketsAwaitingReply: number
}

/** One turn of the chat with "Trợ lý CampusFlow"; the web app keeps the history. */
export interface AssistantTurn {
  role: 'user' | 'assistant'
  content: string
}

/** A message the staff assistant prepared; a moderator reviews, edits and sends it (never sent by itself). */
export interface StaffMessageDraft {
  /** The open conversation to post in; null means a new conversation with the user. */
  ticketId: number | null
  userId: number
  userName: string
  disputeId: number | null
  subject: string | null
  text: string
}

export interface StaffAssistantReply {
  reply: string
  drafts: StaffMessageDraft[]
}

/** What the moderator has open, so the staff assistant needs no ids. */
export interface StaffAssistantContext {
  exchangeId?: number
  disputeId?: number
  ticketId?: number
  userId?: number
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
  code: 'FIRST_DEAL' | 'GENEROUS_GIVER' | 'TRUSTED_TRADER' | 'ECO_HERO' | string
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
  shippingAvailable: boolean
  prepaidOnly: boolean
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
  /** How the visible reviews were verified (paid via CampusFlow count most). */
  reviewBreakdown: ReviewBreakdown
}

export interface ReviewBreakdown {
  viaCampusflow: number
  inPerson: number
  unconfirmed: number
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
  /** When the giver said the item was handed over; the receiver then has 3 days to confirm or object. */
  deliveredAt: string | null
  /** The receiver said they did not get it; the deal no longer completes by itself. */
  receiverObjected: boolean
  /** The receiver confirmed receipt themselves (rather than the deal completing automatically). */
  receiverConfirmed: boolean
  /** The price proposal on the table (SALE negotiation), and who made it. */
  offerPrice: number | null
  offerBy: 'REQUESTER' | 'OWNER' | null
  /** Fixed when the deal is accepted. */
  agreedPrice: number | null
  /** MEETUP = gặp trực tiếp; SHIPPING = gửi qua đơn vị vận chuyển (thanh toán online trước). */
  deliveryMethod: DeliveryMethod
  /** Recipient, phone and address; for the buyer, and for the seller while the deal is open. */
  shippingAddress: string | null
  /** What the buyer pays online (the price; the courier's fee is paid by the receiver on delivery). */
  amountDue: number | null
  acceptedAt: string | null
  /** Prepaid deals: pay before this or the deal is cancelled (and counts against the buyer). */
  payBy: string | null
  /** When the buyer's online payment arrived. */
  paidAt: string | null
  shippedAt: string | null
  shippingCarrier: string | null
  trackingCode: string | null
  /** The buyer chose to send the item back instead of accepting it; null when they did not. */
  itemReturn: ItemReturn | null
  /** When the buyer accepted the item (or the deal completed by itself). */
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export type ReturnReason = 'NOT_AS_DESCRIBED' | 'DAMAGED' | 'WRONG_ITEM' | 'NOT_WORKING' | 'CHANGED_MIND' | 'OTHER'

/** A return in progress: the buyer pays the postage; the seller confirms it came back, or disputes it. */
export interface ItemReturn {
  requestedAt: string
  reason: ReturnReason
  reasonLabel: string
  note: string | null
  sentAt: string | null
  carrier: string | null
  trackingCode: string | null
  /** The seller said it came back wrong: staff decide, no automatic refund. */
  disputedAt: string | null
  /** What the seller says is wrong with the returned item. */
  disputeNote: string | null
}

/** One open return in the staff queue (separate from support). */
export interface StaffReturnEntry {
  dealId: number
  itemTitle: string
  buyerId: number
  buyerName: string
  sellerId: number
  sellerName: string
  deliveryMethod: DeliveryMethod
  /** Held by CampusFlow; null when the buyer paid in cash. */
  amountHeld: number | null
  itemReturn: ItemReturn
}

/** An internal note staff keep about a user (the user never sees it). */
export interface StaffNote {
  id: number
  content: string
  authorId: number
  authorName: string
  createdAt: string
}

export type DeliveryMethod = 'MEETUP' | 'SHIPPING'

export interface PriceOffer {
  amount: number
  byOwner: boolean
  createdAt: string
}

/** RELEASE_PENDING / REFUND_PENDING: real money (payOS) waiting for an admin to pay the seller out or refund the buyer. */
export type PaymentStatus = 'PENDING' | 'PAID' | 'RELEASE_PENDING' | 'SETTLED' | 'REFUND_PENDING' | 'REFUNDED' | 'FAILED' | 'EXPIRED'

export interface Payment {
  id: number
  exchangeRequestId: number
  itemId: number
  itemTitle: string
  amount: number
  /** MOCK = simulator (no money); PAYOS = real VietQR bank transfer. */
  provider: 'MOCK' | 'PAYOS'
  status: PaymentStatus
  txnRef: string
  /** True when the viewer is the buyer. */
  payer: boolean
  payerName: string
  payeeName: string
  /** Where the buyer finishes paying (payOS page or the simulator); only while pending. */
  checkoutUrl: string | null
  /** VietQR content to draw as a QR code in the deal page; only for the buyer while pending. */
  qrCode: string | null
  /** What actually arrived, as reported by payOS. */
  paidAmount: number | null
  /** Why the money waits for an admin (refund reasons). */
  note: string | null
  /** Bank reference of the admin's transfer to the seller. */
  payoutReference: string | null
  payoutAt: string | null
  /** Set when staff split the money: the buyer's part (the rest goes to the seller). */
  refundAmount: number | null
  /** Bank reference of the admin's refund to the buyer. */
  refundReference: string | null
  refundedAt: string | null
  createdAt: string
  expiresAt: string
  paidAt: string | null
  closedAt: string | null
}

export type ReviewDealKind = 'VIA_CAMPUSFLOW' | 'IN_PERSON' | 'UNCONFIRMED'

export type LowRatingReason =
  | 'NO_SHOW'
  | 'NOT_AS_DESCRIBED'
  | 'DAMAGED_OR_FAKE'
  | 'UNRESPONSIVE'
  | 'RUDE'
  | 'PAYMENT_ISSUE'
  | 'OTHER'

export interface Review {
  id: number
  rating: number
  comment: string | null
  lowRatingReason: LowRatingReason | null
  dealKind: ReviewDealKind
  reviewer: UserSummary
  reviewee: UserSummary
  exchangeRequestId: number
  itemTitle: string
  reply: string | null
  repliedAt: string | null
  editCount: number
  editedAt: string | null
  /** How many more times the writer may change it (0 once the 30-day window closed). */
  editsLeft: number
  editableUntil: string | null
  /** Until then the writer may still lower the rating; null once it can only go up. */
  lowerableUntil: string | null
  resolvedAt: string | null
  underReview: boolean
  hidden: boolean
  createdAt: string
}

export interface ReviewInput {
  rating: number
  comment: string | null
  lowRatingReason: LowRatingReason | null
}

export interface ReviewMessage {
  id: number
  senderId: number
  senderName: string
  content: string
  createdAt: string
}

export type ReviewMediationReason = 'FALSE_REVIEW' | 'EXTORTION' | 'HARASSMENT' | 'OTHER'

export interface StaffReview {
  review: Review
  suspectedRetaliation: boolean
  contradictsDeal: boolean
  weightReduced: boolean
  weight: number
  edits: { oldRating: number; newRating: number; oldComment: string | null; editedAt: string }[]
  reviewsGiven: number
  lowRatingsGiven: number
  messageCount: number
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
  item: { id: number; title: string; thumbnailUrl: string | null; status: ItemStatus }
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
export type ReportReason =
  | 'SCAM'
  | 'PROHIBITED_ITEM'
  | 'INAPPROPRIATE'
  | 'SPAM'
  | 'HARASSMENT'
  | 'COUNTERFEIT'
  | 'FALSE_REVIEW'
  | 'REVIEW_EXTORTION'
  | 'OTHER'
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
  /** Set when a participant reported a problem about a deal. */
  relatedExchangeId: number | null
  category: DealProblemReason | null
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

export type DealProblemReason =
  | 'NO_SHOW'
  | 'NOT_AS_DESCRIBED'
  | 'WANT_REFUND'
  | 'WRONG_AMOUNT'
  | 'NOT_RECEIVED'
  | 'DAMAGED_IN_TRANSIT'
  | 'WRONG_ITEM'
  /** The other side deliberately spoils the deal (agrees then vanishes, changes terms...). */
  | 'BAD_FAITH'
  /** The seller says a returned item came back wrong or damaged (own button in the return panel). */
  | 'RETURN_MISMATCH'
  | 'OTHER'

export interface PayoutAccount {
  bankName: string
  accountNumber: string
  /** Always the user's own name, without accents, in capitals. */
  accountHolder: string
  updatedAt: string
  /** Kept for older clients; money can go to the account as soon as it is saved. */
  usableFrom: string
}

export interface PayoutQueueEntry {
  paymentId: number
  txnRef: string
  exchangeRequestId: number
  itemTitle: string
  amount: number
  paidAmount: number | null
  /** What to transfer now: the refund (or the buyer's part of a split), or the seller's payout. */
  transferAmount: number
  status: PaymentStatus
  /** True: back to the buyer; false: to the seller. */
  refund: boolean
  recipientId: number
  recipientName: string
  recipientEmail: string
  account: PayoutAccount | null
  accountUsableFrom: string | null
  note: string | null
  openProblems: number
  /** Why the transfer cannot be recorded yet; null when it can. */
  blockedReason: string | null
  paidAt: string | null
  gatewayReference: string | null
  /** Rule-based warning signs to check before transferring (never block by themselves). */
  riskFlags: PayoutRiskFlag[]
}

export type PayoutRiskFlag =
  | 'NEW_ACCOUNT'
  | 'BANK_ACCOUNT_CHANGED_RECENTLY'
  | 'NOT_CONFIRMED_BY_BUYER'
  | 'QUICK_COMPLETION'
  | 'OPEN_REPORTS'
  | 'LARGE_AMOUNT'

/** An AI note shown with the facts it was written from; text is null when AI is off on the server. */
export interface AiInsight {
  text: string | null
  facts: Record<string, unknown>
  aiAvailable: boolean
  generatedAt: string | null
}

export interface StaffDealPayment {
  txnRef: string
  provider: 'MOCK' | 'PAYOS'
  status: PaymentStatus
  amount: number
  paidAmount: number | null
  gatewayReference: string | null
  note: string | null
  createdAt: string
  paidAt: string | null
  closedAt: string | null
  payoutReference: string | null
  payoutAccount: string | null
  payoutAt: string | null
  refundAmount: number | null
  refundReference: string | null
  refundedAt: string | null
}

export interface StaffDeal {
  id: number
  status: ExchangeStatus
  itemId: number
  itemTitle: string
  itemPrice: number | null
  agreedPrice: number | null
  deliveryMethod: DeliveryMethod
  acceptedAt: string | null
  payBy: string | null
  shippingAddress: string | null
  amountDue: number | null
  buyer: { fullName: string; email: string; phoneNumber: string | null }
  buyerId: number
  seller: { fullName: string; email: string; phoneNumber: string | null }
  sellerId: number
  paidAt: string | null
  shippedAt: string | null
  shippingCarrier: string | null
  trackingCode: string | null
  deliveredAt: string | null
  receiverObjected: boolean
  receiverConfirmed: boolean
  /** Set once the buyer chose to return the item. */
  itemReturn: ItemReturn | null
  completedAt: string | null
  createdAt: string
  payments: StaffDealPayment[]
  tickets: SupportTicket[]
}

/** How reliable a user has been in deals (shown to the other side and to staff). */
export interface TrustSummary {
  completedDeals: number
  /** Strikes in the last 30 days (shown to the other side; they never block on their own). */
  recentStrikes: number
  /** Deals this user cancelled after agreeing (all time). */
  cancelledAfterAccept: number
  warnings: number
  /** Items this user sent back as the buyer in the last 30 days, and in total (shown, never blocking). */
  recentReturns: number
  returns: number
  memberSince: string
  /** Under 7 days old or no completed deal yet. */
  newAccount: boolean
  tradingBlockedUntil: string | null
}

export type StrikeKind =
  | 'BUYER_CANCELLED_AFTER_ACCEPT'
  | 'SELLER_CANCELLED_AFTER_ACCEPT'
  | 'PAYMENT_OVERDUE'
  | 'SHIP_OVERDUE'
  | 'STAFF_CONFIRMED'
  | 'WARNING'

export interface Strike {
  id: number
  kind: StrikeKind
  /** False for warnings: recorded, never blocks. */
  counts: boolean
  note: string | null
  exchangeRequestId: number | null
  createdByName: string | null
  createdAt: string
  pardonedAt: string | null
}

export type CaseOutcome = 'REFUND_BUYER' | 'RELEASE_TO_SELLER' | 'SPLIT'
export type CaseSanction = 'NONE' | 'WARNING' | 'STRIKE' | 'BLOCK_7_DAYS' | 'BAN'

export interface CaseDecision {
  outcome: CaseOutcome
  refundAmount: number | null
  reason: string
  buyerSanction: CaseSanction
  sellerSanction: CaseSanction
  removeItem: boolean
  closeTickets: boolean
}

export interface CaseDecisionResult {
  deal: StaffDeal
  /** Things the admin must still do by hand (e.g. money already paid out). */
  warnings: string[]
}
