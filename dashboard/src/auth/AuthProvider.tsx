import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { getMeRequest, loginRequest, logoutRequest } from '../api/authApi'
import { refreshAccessToken, setSessionExpiredHandler } from '../api/client'
import { ApiError } from '../api/errors'
import { queryClient } from '../api/queryClient'
import { clearAccessToken, setAccessToken } from '../api/tokenStore'
import type { UserResponse } from '../api/types'
import { AuthContext } from './AuthContext'
import type { AuthContextValue, AuthStatus } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<UserResponse | null>(null)

  const endSession = useCallback(() => {
    clearAccessToken()
    queryClient.clear()
    setUser(null)
    setStatus('unauthenticated')
  }, [])

  // Refresh failed while the app was in use => back to the login screen.
  useEffect(() => {
    setSessionExpiredHandler(endSession)
    return () => setSessionExpiredHandler(null)
  }, [endSession])

  // Session restore on page load: the access token is memory-only, so ask the
  // HttpOnly refresh cookie for a new one, then load the user.
  useEffect(() => {
    let cancelled = false
    async function restore() {
      try {
        await refreshAccessToken()
        const me = await getMeRequest()
        if (cancelled) return
        if (me.role === 'admin') {
          setUser(me)
          setStatus('authenticated')
        } else {
          // A non-admin session (e.g. from the main app) must not unlock /admin.
          // Do not call logout here: that would sign the person out of the main app.
          clearAccessToken()
          setStatus('unauthenticated')
        }
      } catch {
        if (cancelled) return
        clearAccessToken()
        setStatus('unauthenticated')
      }
    }
    void restore()
    return () => {
      cancelled = true
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const { user: loggedIn, accessToken } = await loginRequest({ email, password })
    setAccessToken(accessToken)
    if (loggedIn.role !== 'admin') {
      // Revoke the session we just created (clears the refresh cookie), then refuse.
      try {
        await logoutRequest()
      } catch {
        // ignore: local state is cleared below either way
      }
      clearAccessToken()
      // Client-side code (not a server code): the API itself accepts non-admin logins.
      throw new ApiError(403, 'ADMIN_REQUIRED', 'هذا الحساب لا يملك صلاحيات المسؤول.')
    }
    setUser(loggedIn)
    setStatus('authenticated')
  }, [])

  const signOut = useCallback(async () => {
    try {
      await logoutRequest()
    } catch {
      // Network error or expired token: still end the local session.
    }
    endSession()
  }, [endSession])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, signIn, signOut }),
    [status, user, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
