import { getSession, getSessionRevision } from '../auth/session'
import { useSession } from '../../app/providers/session'
import { ApiError } from '../../shared/api/apiError'

export function assertProviderAccount(accountId: string) {
  const session = getSession()
  if (!accountId || session.status !== 'authenticated' || session.user.role !== 'provider' || session.user.id !== accountId) {
    throw new ApiError('A provider session is required.', { kind: 'http', status: 403, body: undefined, retryAfter: null })
  }
}

export function useProviderAccountId() {
  const session = useSession()
  return session.status === 'authenticated' && session.user.role === 'provider' ? session.user.id : ''
}

/** Also detects logging out and back into the same account during a delayed import/read. */
export function providerRequestGuard(accountId: string) {
  assertProviderAccount(accountId)
  const revision = getSessionRevision()
  return () => {
    if (getSessionRevision() !== revision) throw new DOMException('The session changed.', 'AbortError')
    assertProviderAccount(accountId)
  }
}
