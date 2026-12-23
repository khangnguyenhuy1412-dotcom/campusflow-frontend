import { tokenStore } from '../auth/tokenStore'
import type { AuthResponse, Problem } from './types'

/** Empty in development (Vite proxies /api); the backend URL in production, e.g. https://api.campusflow.vn */
export const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

/** Error thrown for every non-2xx response, carrying the backend's Problem Details. */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string>
  /** Seconds to wait before retrying (HTTP 429). */
  readonly retryAfter: number | null

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}, retryAfter: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
    this.retryAfter = retryAfter
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  /** Multipart upload (images); the browser sets the Content-Type with its boundary. */
  formData?: FormData
  /** Send the access token (default true). */
  auth?: boolean
  query?: Record<string, string | number | boolean | undefined | null>
}

/** Turns a relative backend path such as "/uploads/items/a.jpg" into a full URL in production. */
export function assetUrl(path: string | null | undefined): string | null {
  if (!path) return null
  return path.startsWith('/') ? `${API_BASE_URL}${path}` : path
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin)
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
  })
  return API_BASE_URL ? url.toString() : `${url.pathname}${url.search}`
}

async function toApiError(response: Response): Promise<ApiError> {
  let problem: Problem | null = null
  try {
    problem = (await response.json()) as Problem
  } catch {
    // Not JSON (e.g. a proxy error page)
  }
  const retryAfter = response.headers.get('Retry-After')
  return new ApiError(
    response.status,
    problem?.detail ?? problem?.title ?? `Request failed (${response.status})`,
    problem?.errors ?? {},
    retryAfter ? Number(retryAfter) : null,
  )
}

// Several requests may get a 401 at the same moment; they share one refresh call.
let refreshInFlight: Promise<boolean> | null = null

/** Exchanges the stored refresh token for a new token pair. Returns false (and logs out) if it fails. */
export function refreshTokens(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight
  const refreshToken = tokenStore.getRefreshToken()
  if (!refreshToken) return Promise.resolve(false)

  refreshInFlight = fetch(buildUrl('/api/auth/refresh'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })
    .then(async (response) => {
      if (!response.ok) {
        tokenStore.clear()
        return false
      }
      const auth = (await response.json()) as AuthResponse
      tokenStore.set(auth.accessToken, auth.refreshToken)
      return true
    })
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null
    })
  return refreshInFlight
}

/**
 * Calls the backend. Adds the access token, and on a 401 refreshes the tokens once and retries,
 * so an expired 15-minute access token never bothers the user.
 */
export async function api<T>(path: string, options: RequestOptions = {}, retried = false): Promise<T> {
  const { method = 'GET', body, formData, auth = true, query } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = tokenStore.getAccessToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(buildUrl(path, query), {
    method,
    headers,
    body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
  })

  if (response.status === 401 && auth && !retried && tokenStore.getRefreshToken()) {
    if (await refreshTokens()) return api<T>(path, options, true)
  }
  if (!response.ok) throw await toApiError(response)
  if (response.status === 204) return undefined as T
  // A Spring method returning void answers 200 with an empty body: that is a success, not a JSON error
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}
