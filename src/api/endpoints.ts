import { api } from './client'
import type {
  AppNotification,
  AuthResponse,
  Category,
  ChatMessage,
  Conversation,
  CurrentUser,
  ExchangeRequest,
  ExchangeStatus,
  HandoverCode,
  ItemComment,
  ItemDetail,
  ItemImage,
  ItemInput,
  ItemSearchParams,
  ItemStatus,
  ItemSummary,
  Page,
  PublicProfile,
  Review,
  University,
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

function imagesForm(files: File[]): FormData {
  const form = new FormData()
  files.forEach((file) => form.append('files', file))
  return form
}

export const itemsApi = {
  search: (params: ItemSearchParams) =>
    api<Page<ItemSummary>>('/api/items', { query: { ...params } }),
  get: (id: number) => api<ItemDetail>(`/api/items/${id}`),
  create: (input: ItemInput) => api<ItemDetail>('/api/items', { method: 'POST', body: input }),
  update: (id: number, input: ItemInput) => api<ItemDetail>(`/api/items/${id}`, { method: 'PUT', body: input }),
  remove: (id: number) => api<void>(`/api/items/${id}`, { method: 'DELETE' }),
  hide: (id: number) => api<ItemDetail>(`/api/items/${id}/hide`, { method: 'POST' }),
  show: (id: number) => api<ItemDetail>(`/api/items/${id}/show`, { method: 'POST' }),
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
  profile: (id: number) => api<PublicProfile>(`/api/users/${id}`, { auth: false }),
  items: (id: number, page = 0) =>
    api<Page<ItemSummary>>(`/api/users/${id}/items`, { auth: false, query: { page, size: 12 } }),
  reviews: (id: number, page = 0) =>
    api<Page<Review>>(`/api/users/${id}/reviews`, { auth: false, query: { page, size: 10 } }),
  myItems: (status: ItemStatus | undefined, page = 0) =>
    api<Page<ItemSummary>>('/api/users/me/items', { query: { status, page, size: 12 } }),
  updateMe: (data: { fullName: string; studentId: string | null; phoneNumber: string | null }) =>
    api<CurrentUser>('/api/users/me', { method: 'PUT', body: data }),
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
  create: (itemId: number, message: string | null, offeredItemId?: number) =>
    api<ExchangeRequest>('/api/exchange-requests', {
      method: 'POST',
      body: { itemId, message, offeredItemId: offeredItemId ?? null },
    }),
  sent: (status: ExchangeStatus | undefined, page = 0) =>
    api<Page<ExchangeRequest>>('/api/exchange-requests/sent', { query: { status, page, size: 10 } }),
  received: (status: ExchangeStatus | undefined, page = 0) =>
    api<Page<ExchangeRequest>>('/api/exchange-requests/received', { query: { status, page, size: 10 } }),
  get: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}`),
  accept: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/accept`, { method: 'POST' }),
  reject: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/reject`, { method: 'POST' }),
  cancel: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/cancel`, { method: 'POST' }),
  complete: (id: number) => api<ExchangeRequest>(`/api/exchange-requests/${id}/complete`, { method: 'POST' }),
  handoverCode: (id: number) => api<HandoverCode>(`/api/exchange-requests/${id}/handover-code`, { method: 'POST' }),
  confirmHandover: (id: number, code: string) =>
    api<ExchangeRequest>(`/api/exchange-requests/${id}/confirm-handover`, { method: 'POST', body: { code } }),
  review: (id: number, rating: number, comment: string | null) =>
    api<Review>(`/api/exchange-requests/${id}/reviews`, { method: 'POST', body: { rating, comment } }),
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
}

export const chatApi = {
  start: (itemId: number) => api<Conversation>('/api/conversations', { method: 'POST', body: { itemId } }),
  list: (page = 0) => api<Page<Conversation>>('/api/conversations', { query: { page, size: 30 } }),
  unreadCount: () => api<{ unread: number }>('/api/conversations/unread-count'),
  get: (id: number) => api<Conversation>(`/api/conversations/${id}`),
  /** Newest first; pass the oldest loaded id as `before` to load older messages. */
  messages: (id: number, before?: number) =>
    api<ChatMessage[]>(`/api/conversations/${id}/messages`, { query: { before, size: 30 } }),
  send: (id: number, content: string) =>
    api<ChatMessage>(`/api/conversations/${id}/messages`, { method: 'POST', body: { content } }),
  markRead: (id: number) => api<void>(`/api/conversations/${id}/read`, { method: 'POST' }),
}

export const notificationsApi = {
  list: (page = 0) => api<Page<AppNotification>>('/api/notifications', { query: { page, size: 15 } }),
  unreadCount: () => api<{ unread: number }>('/api/notifications/unread-count'),
  markRead: (id: number) => api<void>(`/api/notifications/${id}/read`, { method: 'POST' }),
  markAllRead: () => api<{ unread: number }>('/api/notifications/read-all', { method: 'POST' }),
}
