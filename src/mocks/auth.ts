import { isRole, type AuthGrant, type AuthUser } from '../features/auth/auth.types'

const storageKey = 'absher-mock-role'
const accountRoleKey = 'absher-mock-account-role'

function createGrant(user: AuthUser): AuthGrant {
  return { user, accessToken: null, expiresAt: Infinity }
}

export const mockAuth = {
  register(role: 'client' | 'provider') {
    // Simulate one account per tab. Save only its role, never form input.
    sessionStorage.setItem(accountRoleKey, role)
  },
  requestPasswordReset() {
    // The fixture acts as if a code was emailed. Any six-digit code is accepted.
  },
  verifyPasswordResetCode() {
    return 'mock-reset-token'
  },
  verifyEmail() {
    // The fixture accepts any six-digit sign-up code.
  },
  resendEmailVerification() {
    // The fixture acts as if a new code was emailed.
  },
  resetPassword() {
    // The fixture acts as a successful reset. It never saves the new password.
  },
  /**
   * An email starting with "client", "provider" or "admin" (e.g. provider@example.test) picks that role.
   * Any other email uses the role last registered in this tab, then VITE_MOCK_SESSION, then client.
   */
  login(email?: string) {
    const emailRole = email?.toLowerCase().match(/^(client|provider|admin)/)?.[1]
    const configuredRole = emailRole ?? sessionStorage.getItem(accountRoleKey) ?? import.meta.env.VITE_MOCK_SESSION
    const role = isRole(configuredRole) ? configuredRole : 'client'
    sessionStorage.setItem(storageKey, role)
    return createGrant({ id: `mock-${role}`, role })
  },
  refresh() {
    const role = sessionStorage.getItem(storageKey) ?? import.meta.env.VITE_MOCK_SESSION
    return isRole(role) ? createGrant({ id: `mock-${role}`, role }) : null
  },
  logout() {
    sessionStorage.setItem(storageKey, 'guest')
  },
}
