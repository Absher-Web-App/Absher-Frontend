import { appConfig } from '../../app/config'
import { ApiError } from '../../shared/api/apiError'
import { gatewayRequest } from '../../shared/api/httpClient'
import { isRole, type AuthGrant, type ClientRegistration, type ProviderRegistration, type RegistrationInput, type LoginInput } from './auth.types'
import { loginSchema, registrationSchema } from './auth.schema'

const authOptions = { method: 'POST', credentials: 'include' } as const

function readGrant(response: unknown): AuthGrant {
  try {
    const { accessToken } = response as { accessToken?: unknown }
    const tokenParts = typeof accessToken === 'string' ? accessToken.split('.') : []
    if (typeof accessToken !== 'string' || tokenParts.length !== 3) {
      throw new TypeError('Expected an access token.')
    }

    // These claims inform UI routing. The gateway verifies the token and authorizes requests.
    const payload = tokenParts[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(payload), character => character.charCodeAt(0))
    const { sub, role, exp } = JSON.parse(new TextDecoder().decode(bytes))
    if (typeof sub !== 'string' || !sub || !isRole(role) || !Number.isFinite(exp) || exp * 1000 <= Date.now()) {
      throw new TypeError('Expected a user ID, role, and future expiration.')
    }

    return { accessToken, user: { id: sub, role }, expiresAt: exp * 1000 }
  } catch (error) {
    throw new ApiError('The gateway returned an invalid session.', { kind: 'invalid-response' }, { cause: error })
  }
}

export function isAuthRejection(error: unknown): boolean {
  return error instanceof ApiError && error.details.kind === 'http' &&
    (error.details.status === 401 || error.details.status === 403)
}

async function registerAccount(accountType: 'client' | 'provider', input: RegistrationInput): Promise<void> {
  const { name, email, phone, city, password } = registrationSchema.parse(input)
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    await mockAuth.register(accountType)
    return
  }

  await gatewayRequest(`/auth/register/${accountType}`, {
    ...authOptions,
    response: 'empty',
    json: { name: name.trim(), email: normalizeEmail(email), phone: phone.trim(), city: city.trim(), password },
  })
}

export function registerClient(input: ClientRegistration): Promise<void> {
  return registerAccount('client', input)
}

export function registerProvider(input: ProviderRegistration): Promise<void> {
  return registerAccount('provider', input)
}

export async function login(input: LoginInput): Promise<AuthGrant> {
  const payload = loginSchema.parse(input)
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.login()
  }

  return readGrant(await gatewayRequest<unknown>('/auth/login', {
    ...authOptions,
    json: payload,
  }))
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export async function refresh(): Promise<AuthGrant | null> {
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.refresh()
  }

  try {
    return readGrant(await gatewayRequest<unknown>('/auth/refresh', authOptions))
  } catch (error) {
    if (isAuthRejection(error)) {
      return null
    }
    throw error
  }
}

export async function logout(accessToken: string | null): Promise<void> {
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.logout()
  }

  await gatewayRequest('/auth/logout', {
    ...authOptions,
    response: 'empty',
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  })
}
