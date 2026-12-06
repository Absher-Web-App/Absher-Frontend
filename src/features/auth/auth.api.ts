import { appConfig } from '../../app/config'
import { ApiError } from '../../shared/api/apiError'
import { gatewayRequest } from '../../shared/api/httpClient'
import {
  isRole,
  type AuthGrant,
  type ClientRegistration,
  type ProviderRegistration,
  type LoginInput,
  type RegistrationCodeInput,
  type RegistrationOtp,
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

function readRegistrationOtp(response: unknown): RegistrationOtp {
  const { email, expiresInSeconds, resendCooldownSeconds } = (response ?? {}) as Partial<Record<keyof RegistrationOtp, unknown>>
  if (
    typeof email !== 'string' || !email ||
    typeof expiresInSeconds !== 'number' || !Number.isFinite(expiresInSeconds) ||
    typeof resendCooldownSeconds !== 'number' || !Number.isFinite(resendCooldownSeconds)
  ) {
    throw new ApiError('The gateway returned an invalid verification response.', { kind: 'invalid-response' })
  }
  return { email, expiresInSeconds, resendCooldownSeconds }
}

function registrationPayload({ name, ...fields }: ProviderRegistration) {
  return { ...fields, fullName: name }
}

/**
 * Sign-up step one. The backend stages the account and emails a 6-digit code; the
 * account and its session exist only after `verifyRegistration`.
 * The role comes from the endpoint, never from the request body.
 */
export async function registerClient(input: ClientRegistration): Promise<RegistrationOtp> {
  const payload = clientRegistrationSchema.parse(input)
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.register('client', normalizeEmail(payload.email))
  }

  return readRegistrationOtp(await gatewayRequest<unknown>('/auth/register/client', { ...authOptions, json: registrationPayload(payload) }))
}

export async function registerProvider(input: ProviderRegistration): Promise<RegistrationOtp> {
  const payload = registrationSchema.parse(input)
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.register('provider', normalizeEmail(payload.email))
  }

  return readRegistrationOtp(await gatewayRequest<unknown>('/auth/register/provider', { ...authOptions, json: registrationPayload(payload) }))
}

/** Sign-up step two: the emailed code creates the account and returns its session, like login. */
export async function verifyRegistration(input: RegistrationCodeInput): Promise<AuthGrant> {
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.verifyRegistration()
  }

  return readGrant(await gatewayRequest<unknown>('/auth/register/verify', {
    ...authOptions,
    json: { email: normalizeEmail(input.email), code: input.code },
  }))
}

/** Emails a new sign-up code. Rejected with 401 once the pending sign-up expired or was locked. */
export async function resendRegistrationCode(email: string): Promise<RegistrationOtp> {
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockAuth } = await import('../../mocks/auth')
    return mockAuth.resendRegistrationCode(normalizeEmail(email))
  }

  return readRegistrationOtp(await gatewayRequest<unknown>('/auth/register/resend', {
    method: 'POST',
    json: { email: normalizeEmail(email) },
  }))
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
