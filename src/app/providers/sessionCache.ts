import type { QueryClient } from '@tanstack/react-query'
import { getSession, subscribeSession } from '../../features/auth/session'
import { queryKeys } from '../../shared/lib/queryKeys'

/** Remove role data synchronously when an account leaves or changes. */
export function subscribeSessionCache(queryClient: QueryClient) {
  let previous = getSession()
  return subscribeSession(() => {
    const next = getSession()
    if (previous.status === 'authenticated' && (
      next.status !== 'authenticated' ||
      next.user.id !== previous.user.id ||
      next.user.role !== previous.user.role
    )) {
      queryClient.removeQueries({ queryKey: queryKeys.clientRoot })
      queryClient.removeQueries({ queryKey: queryKeys.providerRoot })
      queryClient.removeQueries({ queryKey: queryKeys.notificationsRoot })
      queryClient.removeQueries({ queryKey: queryKeys.chatRoot })
      queryClient.getMutationCache().clear()
    }
    previous = next
  })
}
