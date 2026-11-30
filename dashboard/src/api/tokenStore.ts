/**
 * Access token lives in JS memory ONLY (never localStorage / sessionStorage).
 * The refresh token is an HttpOnly cookie that JS cannot read.
 */
let accessToken: string | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string): void {
  accessToken = token
}

export function clearAccessToken(): void {
  accessToken = null
}
