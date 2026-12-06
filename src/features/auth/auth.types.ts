export type Role = 'client' | 'provider' | 'admin'

export type AuthUser = { id: string; role: Role }

export type AuthGrant = {
  user: AuthUser
  accessToken: string | null
  expiresAt: number
}

export type Session =
  | { status: 'loading' }
  | { status: 'unavailable' }
  /** `logout` marks a guest who just signed out in this tab, so private pages lead home, not to login. */
  | { status: 'guest'; logout?: 'pending' | 'done' | 'failed' }
  | { status: 'authenticated'; user: AuthUser }

export type LoginInput = {
  email: string
  password: string
}

/** Roles that can sign up themselves. Admins are created by the backend. */
export type RegistrationRole = 'client' | 'provider'

export type ClientRegistration = LoginInput & {
  name: string
  /** E.164 phone number, such as +963939140550. */
  phone: string
  city: string
}

export type ProviderRegistration = LoginInput & { name: string; phone: string; city: string }

/** Sign-up step one stages the account and emails a code; no session exists yet. */
export type RegistrationOtp = {
  /** Trimmed and lowercased by the backend. */
  email: string
  expiresInSeconds: number
  resendCooldownSeconds: number
}

export type RegistrationCodeInput = {
  email: string
  code: string
}

export type PasswordResetCodeInput = {
  email: string
  code: string
}

export type PasswordResetInput = {
  resetToken: string
  password: string
}

export function isRole(value: unknown): value is Role {
  return value === 'client' || value === 'provider' || value === 'admin'
}
