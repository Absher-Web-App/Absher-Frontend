import { createContext } from 'react'
import type { UserResponse } from '../api/types'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export interface AuthContextValue {
  status: AuthStatus
  user: UserResponse | null
  sessionError: string | null
  /** Throws ApiError on failure (including 403 ADMIN_REQUIRED for non-admin accounts). */
  signIn: (email: string, password: string) => Promise<void>
  /** Never throws: always ends with a cleared local session. */
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
