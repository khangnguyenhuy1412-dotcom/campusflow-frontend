import { api } from './client'
import type {
  ReturnReason,
  StaffNote,
  StaffReturnEntry,
  AdminStats,
  AiInsight,
  AiSuggestion,
  AdminUser,
  AppNotification,
  AuditLog,
  AuthResponse,
  Badge,
  BannedKeyword,
  Category,
  ChatMessage,
  Conversation,
  CounterpartSafety,
  AssistantReply,
  AssistantTurn,
  DealChatMessage,
  DealProblemReason,
  DeliveryMethod,
  PayoutAccount,
  StaffAssistantContext,
  StaffAssistantReply,
  StaffDeal,
  Strike,
  TrustSummary,
  CaseDecision,
  CaseDecisionResult,
  Dispute,
  DisputeReason,
  DisputeStatus,
  Evidence,
  CurrentUser,
  ExchangeRequest,
  ExchangeStatus,
  ItemComment,
  ItemCondition,
  ItemDetail,
  ItemImage,
  ItemInput,
  ItemSearchParams,
  ItemStatus,
  ItemSummary,
  Meetup,
  MeetupSpot,
  KeywordAction,
  ModerationAction,
  Page,
  Payment,
  PriceSuggestion,
  PriceOffer,
  PublicProfile,
  ReportDetail,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  Review,
  ReviewInput,
  ReviewMediationReason,
  ReviewMessage,
  StaffReview,
  SupportMessage,
  StaffInbox,
  SupportTicket,
  University,
  UrgentRequest,
  UserStats,
  UserSummary,
  WantedImage,
  WantedPost,
  WantedPostInput,
} from './types'

export const authApi = {
  register: (data: { email: string; password: string; fullName: string; studentId?: string }) =>
    api<AuthResponse>('/api/auth/register', { method: 'POST', body: data, auth: false }),
  login: (email: string, password: string) =>
    api<AuthResponse>('/api/auth/login', { method: 'POST', body: { email, password }, auth: false }),
  verifyEmail: (email: string, code: string) =>
    api<AuthResponse>('/api/auth/verify-email', { method: 'POST', body: { email, code }, auth: false }),
  resendVerification: (email: string) =>
    api<void>('/api/auth/resend-verification', { method: 'POST', body: { email }, auth: false }),
  forgotPassword: (email: string) =>
    api<void>('/api/auth/forgot-password', { method: 'POST', body: { email }, auth: false }),
  resetPassword: (email: string, code: string, newPassword: string) =>
    api<void>('/api/auth/reset-password', { method: 'POST', body: { email, code, newPassword }, auth: false }),
  logout: (refreshToken: string) =>
    api<void>('/api/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }),
  me: () => api<CurrentUser>('/api/users/me'),
}

export const catalogApi = {
  categories: () => api<Category[]>('/api/categories', { auth: false }),
  universities: () => api<University[]>('/api/universities', { auth: false }),
}

export interface CategoryInput {
  name: string
  slug: string
  description: string | null
  iconUrl: string | null
}

export interface UniversityInput {
  name: string
  shortName: string
  emailDomain: string
}

/** Admin-only changes to the category list and the allowed university email domains. */
export const adminCatalogApi = {
  createCategory: (body: CategoryInput) => api<Category>('/api/admin/categories', { method: 'POST', body }),
  updateCategory: (id: number, body: CategoryInput) => api<Category>(`/api/admin/categories/${id}`, { method: 'PUT', body }),
  deleteCategory: (id: number) => api<void>(`/api/admin/categories/${id}`, { method: 'DELETE' }),
  createUniversity: (body: UniversityInput) => api<University>('/api/admin/universities', { method: 'POST', body }),
  updateUniversity: (id: number, body: UniversityInput) => api<University>(`/api/admin/universities/${id}`, { method: 'PUT', body }),
  deleteUniversity: (id: number) => api<void>(`/api/admin/universities/${id}`, { method: 'DELETE' }),
}

/** Optional online payment for accepted SALE deals (payOS or the simulator; held until the hand-over). */
export const paymentsApi = {
  start: (exchangeRequestId: number) => api<Payment>(`/api/exchange-requests/${exchangeRequestId}/payment`, { method: 'POST' }),
  /** Undefined (204) when nobody paid online for this deal. */
  latest: (exchangeRequestId: number) => api<Payment | undefined>(`/api/exchange-requests/${exchangeRequestId}/payment`),
  get: (txnRef: string) => api<Payment>(`/api/payments/${txnRef}`),
  /** Ask payOS again whether the transfer arrived (back from the payment page, or a late webhook). */
  check: (txnRef: string) => api<Payment>(`/api/payments/${txnRef}/check`, { method: 'POST' }),
  mockResult: (txnRef: string, success: boolean) => api<Payment>(`/api/payments/${txnRef}/mock-result`, { method: 'POST', body: { success } }),
  /** The user's own deal record; tradingBlockedUntil set while blocked. */
  myTrust: () => api<TrustSummary>('/api/users/me/trust'),
  history: (page = 0) => api<Page<Payment>>('/api/users/me/payments', { query: { page, size: 20 } }),
  /** Undefined (204) when the user has not added a bank account. */
  payoutAccount: () => api<PayoutAccount | undefined>('/api/users/me/payout-account'),
  savePayoutAccount: (bankName: string, accountNumber: string) =>
    api<PayoutAccount>('/api/users/me/payout-account', { method: 'PUT', body: { bankName, accountNumber } }),
}

function evidenceForm(file: File, caption: string): FormData {
  const form = new FormData()
  form.append('file', file)
  if (caption) form.append('caption', caption)
  return form
}

/** "Cần gấp ở trường": quick help between students of the same university. */
export const urgentApi = {
  board: () => api<UrgentRequest[]>('/api/urgent-requests'),
  mine: () => api<UrgentRequest[]>('/api/urgent-requests/mine'),
  spots: () => api<MeetupSpot[]>('/api/urgent-requests/spots'),
  get: (id: number) => api<UrgentRequest>(`/api/urgent-requests/${id}`),
  create: (body: { content: string; spotId: number | null; placeNote: string | null; minutes: number }) =>
    api<UrgentRequest>('/api/urgent-requests', { method: 'POST', body }),
  respond: (id: number, message: string) => api<UrgentRequest>(`/api/urgent-requests/${id}/responses`, { method: 'POST', body: { message } }),
  choose: (id: number, responseId: number) => api<UrgentRequest>(`/api/urgent-requests/${id}/responses/${responseId}/choose`, { method: 'POST' }),
  cancel: (id: number) => api<UrgentRequest>(`/api/urgent-requests/${id}/cancel`, { method: 'POST' }),
}

/** Optional AI help on the listing form (the server holds the API key). */
export const aiApi = {
  status: () => api<{ enabled: boolean }>('/api/ai/status'),
  suggest: (title: string, photo: File | null) => {
    const form = new FormData()
    form.append('title', title)
    if (photo) form.append('photo', photo)
    return api<AiSuggestion>('/api/ai/listing-suggestion', { method: 'POST', formData: form })
  },
  /** On-page notes; each comes with its facts and is cached on the server until the facts change. */
  itemSafety: (itemId: number) => api<AiInsight>(`/api/ai/items/${itemId}/safety`, { method: 'POST' }),
  profileSummary: (userId: number) => api<AiInsight>(`/api/ai/users/${userId}/summary`, { method: 'POST' }),
  reviewCoach: (input: ReviewInput) => api<AiInsight>('/api/ai/review-coach', { method: 'POST', body: input }),
  reportTriage: (reportId: number) => api<AiInsight>(`/api/moderation/ai/reports/${reportId}/triage`, { method: 'POST' }),
  /** Reads the private thread of the review (audited). */
  reviewAnalysis: (reviewId: number) => api<AiInsight>(`/api/moderation/ai/reviews/${reviewId}/analysis`, { method: 'POST' }),
  staffUserSummary: (userId: number) => api<AiInsight>(`/api/moderation/ai/users/${userId}/summary`, { method: 'POST' }),
  paymentDigest: () => api<AiInsight>('/api/admin/ai/payments/digest', { method: 'POST' }),
  caseDigest: () => api<AiInsight>('/api/moderation/ai/cases/digest', { method: 'POST' }),
}

/** Timestamped, hashed evidence of a deal or a report, and complaints after a deal. */
export const disputesApi = {
  evidence: (exchangeRequestId: number) => api<Evidence[]>(`/api/exchange-requests/${exchangeRequestId}/evidence`),
  addEvidence: (exchangeRequestId: number, file: File, caption: string) =>
    api<Evidence>(`/api/exchange-requests/${exchangeRequestId}/evidence`, { method: 'POST', formData: evidenceForm(file, caption) }),
  /** Undefined (204) when nobody complained. */
  get: (exchangeRequestId: number) => api<Dispute | undefined>(`/api/exchange-requests/${exchangeRequestId}/dispute`),
  open: (exchangeRequestId: number, reason: DisputeReason, description: string) =>
    api<Dispute>(`/api/exchange-requests/${exchangeRequestId}/dispute`, { method: 'POST', body: { reason, description } }),
  respond: (exchangeRequestId: number, response: string) =>
    api<Dispute>(`/api/exchange-requests/${exchangeRequestId}/dispute/response`, { method: 'POST', body: { response } }),
  addReportEvidence: (reportId: number, file: File) =>
    api<Evidence>(`/api/reports/${reportId}/evidence`, { method: 'POST', formData: evidenceForm(file, '') }),
  reportEvidence: (reportId: number) => api<Evidence[]>(`/api/moderation/reports/${reportId}/evidence`),
  queue: (status: DisputeStatus | undefined, page = 0) =>
    api<Page<Dispute>>('/api/moderation/disputes', { query: { status, page, size: 15 } }),
  detail: (id: number) => api<Dispute>(`/api/moderation/disputes/${id}`),
  /** Read-only buyer-seller chat of the deal; every call is written to the audit log. */
  dealChat: (id: number) => api<DealChatMessage[]>(`/api/moderation/disputes/${id}/chat`),
  tickets: (id: number) => api<SupportTicket[]>(`/api/moderation/disputes/${id}/tickets`),
  resolve: (id: number, buyerWins: boolean, note: string | null) =>
    api<Dispute>(`/api/moderation/disputes/${id}/resolve`, { method: 'POST', body: { buyerWins, note } }),
}

/** Where and when to hand an item over, and the admin list of campus spots. */
export const meetupsApi = {
  /** Undefined (204) when nobody proposed a meetup yet. */
  get: (exchangeRequestId: number) => api<Meetup | undefined>(`/api/exchange-requests/${exchangeRequestId}/meetup`),
  spots: (exchangeRequestId: number) => api<MeetupSpot[]>(`/api/exchange-requests/${exchangeRequestId}/meetup-spots`),
  propose: (exchangeRequestId: number, body: { spotId: number | null; customPlace: string | null; meetAt: string }) =>
    api<Meetup>(`/api/exchange-requests/${exchangeRequestId}/meetup`, { method: 'PUT', body }),
  confirm: (exchangeRequestId: number) => api<Meetup>(`/api/exchange-requests/${exchangeRequestId}/meetup/confirm`, { method: 'POST' }),
  allSpots: () => api<MeetupSpot[]>('/api/admin/meetup-spots'),
  addSpot: (body: { universityId: number; name: string; description: string | null }) =>
    api<MeetupSpot>('/api/admin/meetup-spots', { method: 'POST', body }),
  removeSpot: (id: number) => api<void>(`/api/admin/meetup-spots/${id}`, { method: 'DELETE' }),
}

/** Listings the signed-in user saved ("Tin đã lưu"). */
export const favoritesApi = {
  list: (page = 0) => api<Page<ItemSummary>>('/api/users/me/favorites', { query: { page, size: 20 } }),
  ids: () => api<number[]>('/api/users/me/favorites/ids'),
  add: (itemId: number) => api<void>(`/api/users/me/favorites/${itemId}`, { method: 'PUT' }),
  remove: (itemId: number) => api<void>(`/api/users/me/favorites/${itemId}`, { method: 'DELETE' }),
}

/** Admin: words the automatic filter blocks or sends to the moderators. */
export const keywordsApi = {
  list: () => api<BannedKeyword[]>('/api/admin/banned-keywords'),
  add: (phrase: string, action: KeywordAction, reason: ReportReason) =>
    api<BannedKeyword>('/api/admin/banned-keywords', { method: 'POST', body: { phrase, action, reason } }),
  remove: (id: number) => api<void>(`/api/admin/banned-keywords/${id}`, { method: 'DELETE' }),
}

/** Sellers the signed-in user follows (notified of their new listings). */
export const followsApi = {
  follow: (userId: number) => api<void>(`/api/users/${userId}/follow`, { method: 'PUT' }),
  unfollow: (userId: number) => api<void>(`/api/users/${userId}/follow`, { method: 'DELETE' }),
  ids: () => api<number[]>('/api/users/me/following/ids'),
  list: () => api<Page<UserSummary>>('/api/users/me/following', { query: { size: 50 } }),
}

/** Users you blocked: they cannot chat with you or send you exchange requests, and vice versa. */
export const blocksApi = {
  list: () => api<Page<UserSummary>>('/api/blocks', { query: { size: 50 } }),
  block: (userId: number) => api<void>(`/api/blocks/${userId}`, { method: 'POST' }),
  unblock: (userId: number) => api<void>(`/api/blocks/${userId}`, { method: 'DELETE' }),
}

function imagesForm(files: File[]): FormData {
  const form = new FormData()
  files.forEach((file) => form.append('files', file))
  return form
}

export const itemsApi = {
  priceSuggestion: (categoryId: number, condition: ItemCondition) =>
    api<PriceSuggestion>('/api/items/price-suggestion', { query: { categoryId, condition }, auth: false }),
  similar: (id: number, size = 4) => api<ItemSummary[]>(`/api/items/${id}/similar`, { query: { size }, auth: false }),
  search: (params: ItemSearchParams) =>
    api<Page<ItemSummary>>('/api/items', { query: { ...params } }),
  get: (id: number) => api<ItemDetail>(`/api/items/${id}`),
  create: (input: ItemInput) => api<ItemDetail>('/api/items', { method: 'POST', body: input }),
  update: (id: number, input: ItemInput) => api<ItemDetail>(`/api/items/${id}`, { method: 'PUT', body: input }),
  remove: (id: number) => api<void>(`/api/items/${id}`, { method: 'DELETE' }),
  hide: (id: number) => api<ItemDetail>(`/api/items/${id}/hide`, { method: 'POST' }),
  show: (id: number) => api<ItemDetail>(`/api/items/${id}/show`, { method: 'POST' }),
  /** Back to the top of "newest"; once every 24 hours. */
  bump: (id: number) => api<ItemDetail>(`/api/items/${id}/bump`, { method: 'POST' }),
  uploadImages: (id: number, files: File[]) =>
    api<ItemImage[]>(`/api/items/${id}/images`, { method: 'POST', formData: imagesForm(files) }),
  deleteImage: (id: number, imageId: number) =>
    api<ItemImage[]>(`/api/items/${id}/images/${imageId}`, { method: 'DELETE' }),
  setPrimaryImage: (id: number, imageId: number) =>
    api<ItemImage[]>(`/api/items/${id}/images/${imageId}/primary`, { method: 'PUT' }),
}

export const commentsApi = {
  list: (itemId: number, page = 0) =>
    api<Page<ItemComment>>(`/api/items/${itemId}/comments`, { query: { page, size: 20 } }),
  create: (itemId: number, content: string, parentId?: number) =>
    api<ItemComment>(`/api/items/${itemId}/comments`, { method: 'POST', body: { content, parentId: parentId ?? null } }),
  remove: (itemId: number, commentId: number) =>
    api<void>(`/api/items/${itemId}/comments/${commentId}`, { method: 'DELETE' }),
}

export const usersApi = {
  stats: () => api<UserStats>('/api/users/me/stats'),
  profile: (id: number) => api<PublicProfile>(`/api/users/${id}`, { auth: false }),
  myBadges: () => api<Badge[]>('/api/users/me/badges'),
  saveBadgePins: (codes: string[]) => api<Badge[]>('/api/users/me/badges/pins', { method: 'PUT', body: { codes } }),
  badges: (id: number) => api<Badge[]>(`/api/users/${id}/badges`, { auth: false }),
  items: (id: number, page = 0) =>
    api<Page<ItemSummary>>(`/api/users/${id}/items`, { auth: false, query: { page, size: 12 } }),
  reviews: (id: number, page = 0) =>
    api<Page<Review>>(`/api/users/${id}/reviews`, { auth: false, query: { page, size: 10 } }),
  myItems: (status: ItemStatus | undefined, page = 0) =>
    api<Page<ItemSummary>>('/api/users/me/items', { query: { status, page, size: 12 } }),
  updateMe: (data: { fullName: string; studentId: string | null; phoneNumber: string | null }) =>
    api<CurrentUser>('/api/users/me', { method: 'PUT', body: data }),
  updateBio: (bio: string) => api<void>('/api/users/me/bio', { method: 'PUT', body: { bio } }),
  uploadCover: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api<void>('/api/users/me/cover', { method: 'POST', formData: form })
  },
  resetCover: () => api<void>('/api/users/me/cover', { method: 'DELETE' }),
  uploadAvatar: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api<CurrentUser>('/api/users/me/avatar', { method: 'POST', formData: form })
  },
  changePassword: (currentPassword: string, newPassword: string) =>
    api<void>('/api/users/me/password', { method: 'PUT', body: { currentPassword, newPassword } }),
  notificationSettings: (emailNotifications: boolean) =>
    api<CurrentUser>('/api/users/me/notification-settings', { method: 'PUT', body: { emailNotifications } }),
}

export const exchangesApi = {
  create: (
    itemId: number,
    message: string | null,
    offeredItemId?: number,
    offerPrice?: number,
    delivery: { method: DeliveryMethod; address?: string } = { method: 'MEETUP' },
  ) =>
    api<ExchangeRequest>('/api/exchange-requests', {
      method: 'POST',
      body: {
        itemId,
        message,
        offeredItemId: offeredItemId ?? null,
        offerPrice: offerPrice ?? null,
        deliveryMethod: delivery.method,
        shippingAddress: delivery.address ?? null,
      },
    }),
  counterOffer: (id: number, amount: number) =>
    api<ExchangeRequest>(`/api/exchange-requests/${id}/counter-offer`, { method: 'POST', body: { amount } }),
  acceptOffer: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/accept-offer`, { method: 'POST' }),
  offers: (id: number) => api<PriceOffer[]>(`/api/exchange-requests/${id}/offers`),
  sent: (status: ExchangeStatus | undefined, page = 0) =>
    api<Page<ExchangeRequest>>('/api/exchange-requests/sent', { query: { status, page, size: 10 } }),
  received: (status: ExchangeStatus | undefined, page = 0) =>
    api<Page<ExchangeRequest>>('/api/exchange-requests/received', { query: { status, page, size: 10 } }),
  get: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}`),
  accept: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/accept`, { method: 'POST' }),
  /** How reliable the other side of the deal has been. */
  counterpartTrust: (id: number) => api<TrustSummary>(`/api/exchange-requests/${id}/counterpart-trust`),
  /** Seller of a shipping deal: sent the parcel (after the buyer paid). */
  markShipped: (id: number, carrier: string, trackingCode: string) =>
    api<ExchangeRequest>(`/api/exchange-requests/${id}/shipped`, { method: 'POST', body: { carrier, trackingCode } }),
  /** Either side: report a problem to the team; returns the support ticket (add photos to it). */
  reportProblem: (id: number, reason: DealProblemReason, message: string) =>
    api<SupportTicket>(`/api/exchange-requests/${id}/problems`, { method: 'POST', body: { reason, message } }),
  myProblems: (id: number) => api<SupportTicket[]>(`/api/exchange-requests/${id}/problems`),
  reject: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/reject`, { method: 'POST' }),
  cancel: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/cancel`, { method: 'POST' }),
  /** Giver: "I handed it over". Does not complete the deal. */
  markDelivered: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/delivered`, { method: 'POST' }),
  /** Receiver: "I got it". The only way a person completes a deal. */
  confirmReceived: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/received`, { method: 'POST' }),
  /** Receiver: "I did not get it", after the giver marked it delivered. */
  reportNotReceived: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/not-received`, { method: 'POST' }),
  /** Receiver: send the item back instead of accepting it (they pay the postage). */
  requestReturn: (id: number, reason: ReturnReason, note: string) =>
    api<ExchangeRequest>(`/api/exchange-requests/${id}/return`, { method: 'POST', body: { reason, note: note || null } }),
  /** Receiver: the item went back (carrier and waybill for a parcel; nothing for a meetup). */
  returnSent: (id: number, carrier?: string, trackingCode?: string) =>
    api<ExchangeRequest>(`/api/exchange-requests/${id}/return/sent`, {
      method: 'POST',
      body: { carrier: carrier ?? null, trackingCode: trackingCode ?? null },
    }),
  /** Giver: got the item back as it left; the receiver is refunded. */
  returnReceived: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/return/received`, { method: 'POST' }),
  /** The seller says the returned item came back wrong; staff decide (returns queue). */
  returnDispute: (id: number, note: string) =>
    api<ExchangeRequest>(`/api/exchange-requests/${id}/return/dispute`, { method: 'POST', body: { note } }),
  review: (id: number, input: ReviewInput) =>
    api<Review>(`/api/exchange-requests/${id}/reviews`, { method: 'POST', body: input }),
  reviews: (id: number) => api<Review[]>(`/api/exchange-requests/${id}/reviews`),
  updateReview: (reviewId: number, input: ReviewInput) =>
    api<Review>(`/api/reviews/${reviewId}`, { method: 'PUT', body: input }),
  resolveReview: (reviewId: number) => api<Review>(`/api/reviews/${reviewId}/resolve`, { method: 'POST' }),
  reviewMessages: (reviewId: number) => api<ReviewMessage[]>(`/api/reviews/${reviewId}/messages`),
  sendReviewMessage: (reviewId: number, content: string) =>
    api<ReviewMessage>(`/api/reviews/${reviewId}/messages`, { method: 'POST', body: { content } }),
  requestReviewMediation: (reviewId: number, reason: ReviewMediationReason, message: string) =>
    api<Review>(`/api/reviews/${reviewId}/mediation`, { method: 'POST', body: { reason, message } }),
  replyToReview: (reviewId: number, reply: string) =>
    api<Review>(`/api/reviews/${reviewId}/reply`, { method: 'PUT', body: { reply } }),
}

export const wantedApi = {
  board: (categoryId: number | undefined, page = 0) =>
    api<Page<WantedPost>>('/api/wanted-posts', { auth: false, query: { categoryId, page, size: 12 } }),
  get: (id: number) => api<WantedPost>(`/api/wanted-posts/${id}`, { auth: false }),
  create: (input: WantedPostInput) => api<WantedPost>('/api/wanted-posts', { method: 'POST', body: input }),
  update: (id: number, input: WantedPostInput) =>
    api<WantedPost>(`/api/wanted-posts/${id}`, { method: 'PUT', body: input }),
  close: (id: number, fulfilled: boolean) =>
    api<WantedPost>(`/api/wanted-posts/${id}/close`, { method: 'POST', body: { fulfilled } }),
  matches: (id: number) => api<ItemSummary[]>(`/api/wanted-posts/${id}/matches`),
  mine: (page = 0) => api<Page<WantedPost>>('/api/users/me/wanted-posts', { query: { page, size: 20 } }),
  uploadImages: (id: number, files: File[]) =>
    api<WantedImage[]>(`/api/wanted-posts/${id}/images`, { method: 'POST', formData: imagesForm(files) }),
  deleteImage: (id: number, imageId: number) =>
    api<WantedImage[]>(`/api/wanted-posts/${id}/images/${imageId}`, { method: 'DELETE' }),
}

/** One photo or video plus an optional caption, for chat and support messages. */
function attachmentForm(file: File, caption: string): FormData {
  const form = new FormData()
  form.append('file', file)
  if (caption) form.append('content', caption)
  return form
}

export const chatApi = {
  direct: (userId: number) => api<Conversation>(`/api/conversations/direct/${userId}`, { method: 'POST' }),
  start: (itemId: number) => api<Conversation>('/api/conversations', { method: 'POST', body: { itemId } }),
  /** The conversation about a request, for either side (lets the seller write first). */
  startForRequest: (requestId: number) => api<Conversation>(`/api/conversations/for-request/${requestId}`, { method: 'POST' }),
  list: (page = 0) => api<Page<Conversation>>('/api/conversations', { query: { page, size: 30 } }),
  unreadCount: () => api<{ unread: number }>('/api/conversations/unread-count'),
  get: (id: number) => api<Conversation>(`/api/conversations/${id}`),
  /** Newest first; pass the oldest loaded id as `before` to load older messages. */
  messages: (id: number, before?: number) =>
    api<ChatMessage[]>(`/api/conversations/${id}/messages`, { query: { before, size: 30 } }),
  send: (id: number, content: string) =>
    api<ChatMessage>(`/api/conversations/${id}/messages`, { method: 'POST', body: { content } }),
  sendAttachment: (id: number, file: File, caption: string) =>
    api<ChatMessage>(`/api/conversations/${id}/attachments`, { method: 'POST', formData: attachmentForm(file, caption) }),
  safety: (id: number) => api<CounterpartSafety>(`/api/conversations/${id}/safety`),
  markRead: (id: number) => api<void>(`/api/conversations/${id}/read`, { method: 'POST' }),
}

/** "Trợ lý CampusFlow" (Claude Haiku); off when the server has no API key. */
export const assistantApi = {
  status: () => api<{ enabled: boolean }>('/api/assistant/status'),
  chat: (messages: AssistantTurn[], context: { itemId?: number; exchangeId?: number } = {}) =>
    api<AssistantReply>('/api/assistant/chat', {
      method: 'POST',
      body: { messages, contextItemId: context.itemId ?? null, contextExchangeId: context.exchangeId ?? null },
    }),
  /** Staff: neutral summary of a complaint (reads the deal chat, which is audited). */
  disputeSummary: (disputeId: number) => api<{ text: string }>(`/api/moderation/disputes/${disputeId}/ai-summary`, { method: 'POST' }),
  /** Staff: draft of the next support reply, to edit before sending. */
  supportDraft: (ticketId: number) => api<{ text: string }>(`/api/moderation/support-tickets/${ticketId}/ai-draft`, { method: 'POST' }),
  /** Staff: "Trợ lý quản trị" reads users and cases and drafts messages; it never acts. */
  staffChat: (messages: AssistantTurn[], context: StaffAssistantContext) =>
    api<StaffAssistantReply>('/api/moderation/assistant/chat', {
      method: 'POST',
      body: {
        messages,
        contextExchangeId: context.exchangeId ?? null,
        contextDisputeId: context.disputeId ?? null,
        contextTicketId: context.ticketId ?? null,
        contextUserId: context.userId ?? null,
      },
    }),
}

export const notificationsApi = {
  list: (page = 0) => api<Page<AppNotification>>('/api/notifications', { query: { page, size: 15 } }),
  unreadCount: () => api<{ unread: number }>('/api/notifications/unread-count'),
  markRead: (id: number) => api<void>(`/api/notifications/${id}/read`, { method: 'POST' }),
  markAllRead: () => api<{ unread: number }>('/api/notifications/read-all', { method: 'POST' }),
}

export const reportsApi = {
  create: (targetType: ReportTargetType, targetId: number, reason: ReportReason, details: string | null) =>
    api<{ id: number }>('/api/reports', { method: 'POST', body: { targetType, targetId, reason, details } }),
}

/** The ticket API is the same for students and staff, only the base path differs. */
function ticketApi(base: string) {
  return {
    list: (status: 'OPEN' | 'CLOSED' | undefined, page = 0) =>
      api<Page<SupportTicket>>(base, { query: { status, page, size: 20 } }),
    get: (id: number) => api<SupportTicket>(`${base}/${id}`),
    messages: (id: number, before?: number) =>
      api<SupportMessage[]>(`${base}/${id}/messages`, { query: { before, size: 50 } }),
    send: (id: number, content: string) =>
      api<SupportMessage>(`${base}/${id}/messages`, { method: 'POST', body: { content } }),
    sendAttachment: (id: number, file: File, caption: string) =>
      api<SupportMessage>(`${base}/${id}/attachments`, { method: 'POST', formData: attachmentForm(file, caption) }),
    markRead: (id: number) => api<void>(`${base}/${id}/read`, { method: 'POST' }),
    close: (id: number) => api<SupportTicket>(`${base}/${id}/close`, { method: 'POST' }),
  }
}

export const supportApi = {
  ...ticketApi('/api/support/tickets'),
  open: (subject: string, message: string, related: { reportId?: number; disputeId?: number } = {}) =>
    api<SupportTicket>('/api/support/tickets', {
      method: 'POST',
      body: { subject, message, relatedReportId: related.reportId ?? null, relatedDisputeId: related.disputeId ?? null },
    }),
}

export const staffSupportApi = {
  ...ticketApi('/api/moderation/support-tickets'),
  open: (userId: number, subject: string, message: string, related: { reportId?: number; disputeId?: number } = {}) =>
    api<SupportTicket>('/api/moderation/support-tickets', {
      method: 'POST',
      body: { userId, subject, message, relatedReportId: related.reportId ?? null, relatedDisputeId: related.disputeId ?? null },
    }),
  inbox: () => api<StaffInbox>('/api/moderation/inbox'),
  deal: (exchangeId: number) => api<StaffDeal>(`/api/moderation/exchanges/${exchangeId}`),
  /** Both sides' photos and videos of a deal someone raised with staff. */
  /** Open returns: disputed by the seller (waiting for staff) or still with the seller. */
  returns: (disputed: boolean) => api<StaffReturnEntry[]>('/api/moderation/returns', { query: { disputed } }),
  dealEvidence: (exchangeId: number) => api<Evidence[]>(`/api/moderation/exchanges/${exchangeId}/evidence`),
  decideCase: (exchangeId: number, decision: CaseDecision) =>
    api<CaseDecisionResult>(`/api/moderation/exchanges/${exchangeId}/decision`, { method: 'POST', body: decision }),
  userTrust: (userId: number) => api<TrustSummary>(`/api/moderation/users/${userId}/trust`),
  strikes: (userId: number) => api<Strike[]>(`/api/moderation/users/${userId}/strikes`),
  pardon: (strikeId: number) => api<Strike>(`/api/moderation/strikes/${strikeId}/pardon`, { method: 'POST' }),
  /** Internal notes about a user; the user never sees them. */
  notes: (userId: number) => api<StaffNote[]>(`/api/moderation/users/${userId}/notes`),
  addNote: (userId: number, content: string) =>
    api<StaffNote>(`/api/moderation/users/${userId}/notes`, { method: 'POST', body: { content } }),
}

export const moderationApi = {
  reports: (status: ReportStatus | undefined, page = 0) =>
    api<Page<ReportDetail>>('/api/moderation/reports', { query: { status, page, size: 15 } }),
  resolve: (id: number, action: ModerationAction, note: string | null) =>
    api<ReportDetail>(`/api/moderation/reports/${id}/resolve`, { method: 'POST', body: { action, note } }),
  dismiss: (id: number, note: string | null) =>
    api<ReportDetail>(`/api/moderation/reports/${id}/dismiss`, { method: 'POST', body: { note } }),
  removeItem: (id: number, note: string | null) =>
    api<void>(`/api/moderation/items/${id}/remove`, { method: 'POST', body: { note } }),
  hideReview: (id: number, note: string | null) =>
    api<void>(`/api/moderation/reviews/${id}/hide`, { method: 'POST', body: { note } }),
  hideComment: (id: number, note: string | null) =>
    api<void>(`/api/moderation/comments/${id}/hide`, { method: 'POST', body: { note } }),
  /** Moderators can ban; only admins can lift a ban. */
  ban: (id: number, note: string) => api<void>(`/api/moderation/users/${id}/ban`, { method: 'POST', body: { note } }),
  restoreItem: (id: number) => api<void>(`/api/moderation/items/${id}/restore`, { method: 'POST' }),
  restoreReview: (id: number) => api<void>(`/api/moderation/reviews/${id}/restore`, { method: 'POST' }),
  review: (id: number) => api<StaffReview>(`/api/moderation/reviews/${id}`),
  reviewMessages: (id: number) => api<ReviewMessage[]>(`/api/moderation/reviews/${id}/messages`),
  setReviewWeight: (id: number, reduced: boolean, note: string | null) =>
    api<void>(`/api/moderation/reviews/${id}/weight`, { method: 'POST', body: { reduced, note } }),
  restoreComment: (id: number) => api<void>(`/api/moderation/comments/${id}/restore`, { method: 'POST' }),
}

export const adminApi = {
  stats: () => api<AdminStats>('/api/admin/stats'),
  users: (query: string | undefined, status: 'ACTIVE' | 'BANNED' | undefined, page = 0) =>
    api<Page<AdminUser>>('/api/admin/users', { query: { query, status, page, size: 20 } }),
  ban: (id: number, note: string) => api<void>(`/api/admin/users/${id}/ban`, { method: 'POST', body: { note } }),
  unban: (id: number) => api<void>(`/api/admin/users/${id}/unban`, { method: 'POST' }),
  setModerator: (id: number, moderator: boolean) =>
    api<AdminUser>(`/api/admin/users/${id}/moderator`, { method: 'PUT', body: { moderator } }),
  auditLogs: (page = 0) => api<Page<AuditLog>>('/api/admin/audit-logs', { query: { page, size: 30 } }),
}
