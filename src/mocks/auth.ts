import { isRole, type AuthGrant, type AuthUser } from '../features/auth/auth.types'

const storageKey = 'absher-mock-role'

function createGrant(user: AuthUser): AuthGrant {
  return { user, accessToken: null, expiresAt: Infinity }
}

export const mockAuth = {
  register() {
    // The fixture acts as a successful registration. It never saves form input.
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
