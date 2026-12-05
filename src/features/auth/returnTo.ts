import type { Role } from './auth.types'

export function getRoleHome(role: 'client' | 'provider'): string
export function getRoleHome(role: Role): string | null
export function getRoleHome(role: Role): string | null {
  if (role === 'client') return '/client'
  if (role === 'provider') return '/provider/posts'
  return null
}

/** An intent is navigation context, never an authorization or registration field. */
export function getAuthIntent(pathname: string, search: string): 'client' | 'provider' | undefined {
  if (pathname === '/register/provider') return 'provider'
  if (pathname === '/register/client') return 'client'
  const role = new URLSearchParams(search).get('role')
  return role === 'client' || role === 'provider' ? role : undefined
}

export function getRoleReturnTo(value: unknown, role: Role): string | undefined {
  if (role !== 'client' && role !== 'provider') return undefined
  if (typeof value !== 'string' || !value.startsWith('/')) return undefined

  try {
    const origin = window.location.origin
    const url = new URL(value, origin)
    if (url.origin === origin && new RegExp(`^/${role}(?:/|$)`, 'i').test(url.pathname)) {
      return url.pathname + url.search + url.hash
    }
  } catch {
    return undefined
  }
}

export function getClientReturnTo(value: unknown): string | undefined {
  return getRoleReturnTo(value, 'client')
}

export function getProviderReturnTo(value: unknown): string | undefined {
  return getRoleReturnTo(value, 'provider')
}

export function getAuthReturnTo(value: unknown): string | undefined {
  return getProviderReturnTo(value) ?? getClientReturnTo(value)
}
