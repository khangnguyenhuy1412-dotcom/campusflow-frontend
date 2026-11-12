/**
 * Where the tokens live.
 * - The access token (15 min) is kept only in memory: it disappears on reload and is never
 *   written to storage, which limits what a cross-site-scripting bug could steal.
 * - The refresh token (7 days) is kept in localStorage so the user stays logged in across
 *   reloads. The backend rotates it on every use and revokes every session if an old one is
 *   reused, which limits the damage if it leaks.
 */
const REFRESH_KEY = 'campusflow.refreshToken'

let accessToken: string | null = null
const listeners = new Set<() => void>()

function readRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY)
  } catch {
    return null
  }
}

export const tokenStore = {
  getAccessToken: () => accessToken,
  getRefreshToken: readRefreshToken,

  set(access: string, refresh: string) {
    accessToken = access
    try {
      localStorage.setItem(REFRESH_KEY, refresh)
    } catch {
      // Private mode / storage disabled: the session simply does not survive a reload
    }
    listeners.forEach((listener) => listener())
  },

  clear() {
    accessToken = null
    try {
      localStorage.removeItem(REFRESH_KEY)
    } catch {
      // ignore
    }
    listeners.forEach((listener) => listener())
  },

  /** Called whenever tokens change (e.g. a failed refresh logs the user out). */
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
