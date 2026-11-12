import { api } from './client'
import type {
  AuthResponse,
  Category,
  CurrentUser,
  ItemComment,
  ItemDetail,
  ItemSearchParams,
  ItemSummary,
  Page,
  University,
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

export const itemsApi = {
  search: (params: ItemSearchParams) =>
    api<Page<ItemSummary>>('/api/items', { query: { ...params } }),
  get: (id: number) => api<ItemDetail>(`/api/items/${id}`),
}

export const commentsApi = {
  list: (itemId: number, page = 0) =>
    api<Page<ItemComment>>(`/api/items/${itemId}/comments`, { query: { page, size: 20 } }),
  create: (itemId: number, content: string, parentId?: number) =>
    api<ItemComment>(`/api/items/${itemId}/comments`, { method: 'POST', body: { content, parentId: parentId ?? null } }),
  remove: (itemId: number, commentId: number) =>
    api<void>(`/api/items/${itemId}/comments/${commentId}`, { method: 'DELETE' }),
}
