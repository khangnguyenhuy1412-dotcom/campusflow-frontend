import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { refreshTokens } from '../api/client'
import { authApi } from '../api/endpoints'
import type { AuthResponse, CurrentUser } from '../api/types'
import { AuthContext, type AuthStatus } from './context'
import { tokenStore } from './tokenStore'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  // Without a stored refresh token there is no session to restore, so skip the loading state
  const [status, setStatus] = useState<AuthStatus>(() => (tokenStore.getRefreshToken() ? 'loading' : 'anonymous'))

  const reloadUser = useCallback(async () => {
    try {
      setUser(await authApi.me())
      setStatus('authenticated')
    } catch {
      setUser(null)
      setStatus('anonymous')
    }
  }, [])

  // On start, a stored refresh token restores the session (the access token is never stored)
  useEffect(() => {
    if (!tokenStore.getRefreshToken()) return
    refreshTokens().then((ok) => (ok ? reloadUser() : setStatus('anonymous')))
  }, [reloadUser])

  // A failed refresh anywhere in the app clears the tokens: reflect that here
  useEffect(
    () =>
      tokenStore.subscribe(() => {
        if (!tokenStore.getRefreshToken()) {
          setUser(null)
          setStatus('anonymous')
        }
      }),
    [],
  )

  const signIn = useCallback((auth: AuthResponse) => {
    tokenStore.set(auth.accessToken, auth.refreshToken)
    setUser(auth.user)
    setStatus('authenticated')
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = tokenStore.getRefreshToken()
    tokenStore.clear()
    if (refreshToken) {
      // Revoke the session on the server too; ignore network errors, we are logged out locally anyway
      await authApi.logout(refreshToken).catch(() => undefined)
    }
  }, [])

  const value = useMemo(
    () => ({ user, status, signIn, logout, reloadUser }),
    [user, status, signIn, logout, reloadUser],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
