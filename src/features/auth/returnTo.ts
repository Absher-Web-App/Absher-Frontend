export function getClientReturnTo(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.startsWith('/')) return undefined

  try {
    const origin = window.location.origin
    const url = new URL(value, origin)
    if (url.origin === origin && /^\/client(?:\/|$)/i.test(url.pathname)) {
      return url.pathname + url.search + url.hash
    }
  } catch {
    return undefined
  }
}
