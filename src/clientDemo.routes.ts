export type ClientDemoRoute =
  | { page: 'offers' }
  | { page: 'payments' }
  | { page: 'provider'; providerId: string }

export function getClientDemoRoute({ pathname, search }: Pick<Location, 'pathname' | 'search'>):
  ClientDemoRoute | null {
  const [, providerId] = /^\/client\/providers\/([^/]+)\/?$/.exec(pathname) ?? []
  if (providerId) return { page: 'provider', providerId }
  if (pathname === '/client/payments' || pathname === '/client/payments/') return { page: 'payments' }
  if (new URLSearchParams(search).has('offers-demo')) return { page: 'offers' }
  return null
}
