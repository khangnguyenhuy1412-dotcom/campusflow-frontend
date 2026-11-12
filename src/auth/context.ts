import { createContext } from 'react'
import type { AuthResponse, CurrentUser } from '../api/types'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface AuthContextValue {
  user: CurrentUser | null
  status: AuthStatus
  /** Stores tokens and the user from a login/register/verify response. */
  signIn: (auth: AuthResponse) => void
  logout: () => Promise<void>
  /** Reloads the current user, e.g. after editing the profile. */
  reloadUser: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
