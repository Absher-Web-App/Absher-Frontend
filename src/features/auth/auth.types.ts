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
  | { status: 'guest'; logout?: 'pending' | 'failed' }
  | { status: 'authenticated'; user: AuthUser }

export type LoginInput = {
  email: string
  password: string
}

export type ClientRegistration = LoginInput & {
  name: string
  phone: string
  city: string
}

export function isRole(value: unknown): value is Role {
  return value === 'client' || value === 'provider' || value === 'admin'
}
