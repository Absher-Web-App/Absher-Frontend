import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { getMeRequest, loginRequest, logoutRequest } from '../api/authApi'
import { invalidateAdminSession, refreshAccessToken, setSessionExpiredHandler } from '../api/client'
import { ApiError, getErrorMessage, isApiError } from '../api/errors'
import { queryClient } from '../api/queryClient'
import { setAccessToken } from '../api/tokenStore'
import type { UserResponse } from '../api/types'
import i18n from '../i18n'
import { AuthContext } from './AuthContext'
import type { AuthContextValue, AuthStatus } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(__DASHBOARD_DEMO__ ? 'unauthenticated' : 'loading')
  const [user, setUser] = useState<UserResponse | null>(null)

  const [sessionError, setSessionError] = useState<string | null>(null)

  const endSession = useCallback((error?: unknown, nextStatus: AuthStatus = 'unauthenticated') => {
    invalidateAdminSession()
    queryClient.clear()
    setUser(null)
    setSessionError(error ? getErrorMessage(error) : null)
    setStatus(nextStatus)
  }, [])

  // Refresh failed while the app was in use => back to the login screen.
  useEffect(() => {
    setSessionExpiredHandler(endSession)
    return () => setSessionExpiredHandler(null)
  }, [endSession])

  // Session restore on page load: the access token is memory-only, so ask the
  // HttpOnly refresh cookie for a new one, then load the user.
  useEffect(() => {
    if (__DASHBOARD_DEMO__) return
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
          endSession()
        }
      } catch (error) {
        if (cancelled || (isApiError(error) && error.code === 'SESSION_ENDED')) return
        endSession(isApiError(error) && error.status === 401 ? undefined : error)
      }
    }
    void restore()
    return () => {
      cancelled = true
    }
  }, [endSession])

  const signIn = useCallback(async (email: string, password: string) => {
    setSessionError(null)
    const { user: loggedIn, accessToken } = await loginRequest({ email, password })
    setAccessToken(accessToken)
    if (loggedIn.role !== 'admin') {
      // Revoke the session we just created (clears the refresh cookie), then refuse.
      try {
        await logoutRequest()
      } catch {
        // ignore: local state is cleared below either way
      }
      invalidateAdminSession()
      // Client-side code (not a server code): the API itself accepts non-admin logins.
      throw new ApiError(403, 'ADMIN_REQUIRED', i18n.t('errors.adminRequired'))
    }
    setUser(loggedIn)
    setStatus('authenticated')
  }, [])

  const signOut = useCallback(async () => {
    const request = logoutRequest()
    endSession(undefined, 'loading')
    try {
      await request
    } catch (error) {
      // Local data and private previews were cleared as soon as sign-out started.
      setSessionError(getErrorMessage(error))
    } finally {
      setStatus('unauthenticated')
    }
  }, [endSession])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, sessionError, signIn, signOut }),
    [status, user, sessionError, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
