import { ApiError } from '../../shared/api/apiError'
import { gatewayRequest } from '../../shared/api/httpClient'
import { login, logout, refresh, verifyRegistration } from './auth.api'
import type { AuthGrant, LoginInput, RegistrationCodeInput, Session } from './auth.types'
import { appConfig } from '../../app/config'

let session: Session = { status: 'loading' }
let grant: AuthGrant | null = null
let revision = 0
let refreshing: Promise<AuthGrant | null> | undefined
let restoring: Promise<void> | undefined
let changing = false
const listeners = new Set<() => void>()

export function getSession(): Session {
  return session
}

export function getSessionRevision() { return revision }

/** For the shared realtime handshake. Keep the token out of the public session snapshot. */
export function getSessionAccessToken(): string | null {
  return grant?.accessToken ?? null
}

/** True while the session cannot accept a sign-in, such as during restore or logout. */
export function isSessionBusy(current: Session): boolean {
  return current.status === 'loading' || (current.status === 'guest' && current.logout === 'pending')
}

export function subscribeSession(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function publish(next: Session) {
  session = next
  listeners.forEach(listener => listener())
}

function setGrant(next: AuthGrant | null, fallback: Session = { status: 'guest' }) {
  if (grant?.user.id !== next?.user.id || grant?.user.role !== next?.user.role) {
    revision += 1
  }
  grant = next
  publish(next ? { status: 'authenticated', user: next.user } : fallback)
}

function refreshSession(): Promise<AuthGrant | null> {
  if (changing) return Promise.resolve(null)

  const startedAt = revision
  refreshing ??= refresh().then(next => {
    if (changing || startedAt !== revision) return null
    setGrant(next)
    return next
  }).catch(error => {
    if (!changing && startedAt === revision) {
      const invalid = error instanceof ApiError && error.details.kind === 'invalid-response'
      setGrant(null, invalid ? { status: 'guest' } : { status: 'unavailable' })
    }
    throw error
  }).finally(() => { refreshing = undefined })

  return refreshing
}

/** A socket action can be the first use of this session after its token expires. */
export async function refreshAccessTokenIfExpired() {
  if (grant && grant.expiresAt <= Date.now()) await refreshSession()
}

export function restoreSession(): Promise<void> {
  if (restoring) return restoring
  if (changing || (session.status !== 'loading' && session.status !== 'unavailable')) {
    return Promise.resolve()
  }

  publish({ status: 'loading' })
  restoring = refreshSession().then(() => undefined).catch(() => {
    if (!changing && session.status === 'loading') publish({ status: 'unavailable' })
  }).finally(() => { restoring = undefined })
  return restoring
}

async function changeSession(action: () => Promise<void>, pending: Session) {
  if (changing) throw new Error('An account action is already in progress.')
  changing = true
  setGrant(null, pending)
  try {
    // Wait for an in-flight refresh to finish rotating the cookie before changing it.
    await refreshing?.catch(() => undefined)
    await action()
  } finally {
    changing = false
  }
}

export class AdminPortalSignInError extends Error {
  constructor() {
    super('Admin accounts sign in through the Admin Dashboard.')
    this.name = 'AdminPortalSignInError'
  }
}

/**
 * `beforeSession` runs with the new grant before the app adopts it. If it throws, the
 * app stays signed out and the error reaches the caller.
 */
export function signIn(input: LoginInput, beforeSession?: (grant: AuthGrant) => Promise<void>) {
  return startSession(() => login(input), beforeSession)
}

/** Sign-up step two: the emailed code creates the account, and its session starts like a sign-in. */
export function completeRegistration(input: RegistrationCodeInput, beforeSession?: (grant: AuthGrant) => Promise<void>) {
  return startSession(() => verifyRegistration(input), beforeSession)
}

function startSession(obtain: () => Promise<AuthGrant>, beforeSession?: (grant: AuthGrant) => Promise<void>) {
  return changeSession(async () => {
    const next = await obtain()
    try {
      if (next.user.role === 'admin') throw new AdminPortalSignInError()
      await beforeSession?.(next)
    } catch (error) {
      // Drop the server session too, so a reload does not restore it.
      await logout(next.accessToken).catch(() => {
        publish({ status: 'guest', logout: 'failed' })
      })
      throw error
    }
    setGrant(next)
  }, { status: 'guest' })
}

/** Development preview only. This never changes the role of a real account. */
export async function previewDemoRole(role: 'client' | 'provider') {
  if (!import.meta.env.DEV || !appConfig.useMockApi) throw new Error('Demo preview is unavailable.')
  return changeSession(async () => {
    const { mockAuth } = await import('../../mocks/auth')
    mockAuth.register(role)
    setGrant(await mockAuth.login())
  }, { status: 'loading' })
}

export function signOut() {
  if (changing) return Promise.resolve()
  const accessToken = grant?.accessToken ?? null
  return changeSession(async () => {
    try {
      await logout(accessToken)
      publish({ status: 'guest', logout: 'done' })
    } catch {
      publish({ status: 'guest', logout: 'failed' })
    }
  }, { status: 'guest', logout: 'pending' })
}

function isUnauthorized(error: unknown) {
  return error instanceof ApiError && error.details.kind === 'http' && error.details.status === 401
}

/** Use for private gateway calls. Only reads and explicitly replayable writes retry after a 401. */
export async function authenticatedRequest<T = void>(
  path: Parameters<typeof gatewayRequest>[0],
  { retryOnUnauthorized = false, ...options }: NonNullable<Parameters<typeof gatewayRequest>[1]> & { retryOnUnauthorized?: boolean } = {},
): Promise<T> {
  const startedAt = revision
  const checkSession = () => {
    options.signal?.throwIfAborted()
    if (startedAt !== revision || changing) {
      throw new DOMException('The session changed.', 'AbortError')
    }
  }
  const send = async (current: AuthGrant | null) => {
    checkSession()
    if (!current?.accessToken) {
      throw new ApiError('A gateway session is required.', {
        kind: 'http', status: 401, body: undefined, retryAfter: null,
      })
    }
    const headers = new Headers(options.headers)
    headers.set('Authorization', `Bearer ${current.accessToken}`)
    const result = await gatewayRequest<T>(path, { ...options, headers })
    checkSession()
    return result
  }

  checkSession()
  const expired = grant !== null && grant.expiresAt <= Date.now()
  const initial = expired ? await refreshSession() : grant
  try {
    return await send(initial)
  } catch (error) {
    checkSession()
    if (!initial?.accessToken || !isUnauthorized(error)) throw error
    if (expired) {
      if (grant === initial) setGrant(null)
      throw error
    }

    const updated = grant === initial ? await refreshSession() : grant
    checkSession()
    const method = options.method?.toUpperCase() ?? 'GET'
    if (!updated || (!retryOnUnauthorized && method !== 'GET' && method !== 'HEAD')) throw error

    try {
      return await send(updated)
    } catch (retryError) {
      checkSession()
      if (grant === updated && isUnauthorized(retryError)) setGrant(null)
      throw retryError
    }
  }
}
