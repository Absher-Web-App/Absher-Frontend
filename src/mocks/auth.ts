import { isRole, type AuthGrant, type AuthUser } from '../features/auth/auth.types'

const storageKey = 'absher-mock-role'

function createGrant(user: AuthUser): AuthGrant {
  return { user, accessToken: null, expiresAt: Infinity }
}

export const mockAuth = {
  register() {
    // The fixture acts as a successful registration. It never saves form input.
  },
  requestPasswordReset() {
    // The fixture acts as if a code was emailed. Any six-digit code is accepted.
  },
  verifyPasswordResetCode() {
    return 'mock-reset-token'
  },
  resetPassword() {
    // The fixture acts as a successful reset. It never saves the new password.
  },
  login() {
    sessionStorage.setItem(storageKey, 'client')
    return createGrant({ id: 'mock-client', role: 'client' })
  },
  refresh() {
    const role = sessionStorage.getItem(storageKey) ?? import.meta.env.VITE_MOCK_SESSION
    return isRole(role) ? createGrant({ id: `mock-${role}`, role }) : null
  },
  logout() {
    sessionStorage.setItem(storageKey, 'guest')
  },
}
