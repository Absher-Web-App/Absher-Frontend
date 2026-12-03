import { appConfig } from '../../app/config'
import { ApiError } from '../../shared/api/apiError'
import { gatewayRequest } from '../../shared/api/httpClient'
import {
  isRole,
  type AuthGrant,
  type ClientRegistration,
  type ProviderRegistration,
  type LoginInput,
  type PasswordResetCodeInput,
  type PasswordResetInput,
} from './auth.types'
import { clientRegistrationSchema, loginSchema, registrationSchema } from './auth.schema'

const authOptions = { method: 'POST', credentials: 'include' } as const
export const supportsPasswordReset = import.meta.env.DEV && appConfig.useMockApi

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

function registrationPayload({ name, ...fields }: ProviderRegistration) {
  return { ...fields, fullName: name }
}

/** The role comes from the endpoint, never from the request body. */
export async function registerClient(input: ClientRegistration): Promise<void> {
  const payload = clientRegistrationSchema.parse(input)
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    await mockAuth.register('client')
    return
  }

  await gatewayRequest('/auth/register/client', { ...authOptions, response: 'empty', json: registrationPayload(payload) })
}

export async function registerProvider(input: ProviderRegistration): Promise<void> {
  const payload = registrationSchema.parse(input)
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.register('provider')
  }
  await gatewayRequest('/auth/register/provider', { ...authOptions, response: 'empty', json: registrationPayload(payload) })
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.requestPasswordReset()
  }

  await gatewayRequest('/auth/password/forgot', {
    method: 'POST',
    response: 'empty',
    json: { email: normalizeEmail(email) },
  })
}

/**
 * Email verification after client sign-up. Only the mock API has it until the gateway
 * endpoints are wired; without it, registration goes straight to login as before.
 */
export const supportsEmailVerification = import.meta.env.DEV && appConfig.useMockApi

/** Confirms the code emailed after sign-up. */
export async function verifyEmail(input: { email: string; code: string }): Promise<void> {
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.verifyEmail()
  }

  // TODO(api): confirm the path and body with the backend.
  await gatewayRequest('/auth/email/verify', {
    method: 'POST',
    response: 'empty',
    json: { email: normalizeEmail(input.email), code: input.code },
  })
}

/** Emails a new sign-up verification code. */
export async function resendEmailVerification(email: string): Promise<void> {
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.resendEmailVerification()
  }

  // TODO(api): confirm the path and body with the backend.
  await gatewayRequest('/auth/email/resend', {
    method: 'POST',
    response: 'empty',
    json: { email: normalizeEmail(email) },
  })
}

/** Exchanges the emailed code for a short-lived token that authorizes one password reset. */
export async function verifyPasswordResetCode(input: PasswordResetCodeInput): Promise<string> {
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.verifyPasswordResetCode()
  }

  const response = await gatewayRequest<unknown>('/auth/password/verify', {
    method: 'POST',
    json: { email: normalizeEmail(input.email), code: input.code },
  })
  const resetToken = (response as { resetToken?: unknown } | null)?.resetToken
  if (typeof resetToken !== 'string' || !resetToken) {
    throw new ApiError('The gateway returned an invalid reset token.', { kind: 'invalid-response' })
  }
  return resetToken
}

export async function resetPassword(input: PasswordResetInput): Promise<void> {
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.resetPassword()
  }

  await gatewayRequest('/auth/password/reset', {
    method: 'POST',
    response: 'empty',
    json: { resetToken: input.resetToken, password: input.password },
  })
}

export async function login(input: LoginInput): Promise<AuthGrant> {
  const payload = loginSchema.parse(input)
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.login(payload.email)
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
