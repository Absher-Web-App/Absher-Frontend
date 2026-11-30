import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, useSyncExternalStore, type PropsWithChildren } from 'react'
import { getSession, restoreSession, subscribeSession } from '../../features/auth/session'
import { installContactPrivacy } from '../../features/provider/jobs/contact-privacy'
import { ApiError } from '../../shared/api/apiError'
import { queryKeys } from '../../shared/lib/queryKeys'
import { SessionContext } from './session'

export function AppProviders({ children }: PropsWithChildren) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => {
          if (failureCount >= 1 || !(error instanceof ApiError)) {
            return false
          }

          const details = error.details
          return details.kind === 'network' ||
            (details.kind === 'http' && [500, 502, 503, 504].includes(details.status))
        },
      },
      mutations: {
        retry: false,
      },
    },
  }))
  const session = useSyncExternalStore(subscribeSession, getSession)

  useEffect(() => installContactPrivacy(queryClient), [queryClient])

  useEffect(() => {
    let previous = getSession()
    const unsubscribe = subscribeSession(() => {
      const next = getSession()
      if (previous.status === 'authenticated' && (
        next.status !== 'authenticated' ||
        next.user.id !== previous.user.id ||
        next.user.role !== previous.user.role
      )) {
        queryClient.removeQueries({ queryKey: queryKeys.clientRoot })
        queryClient.removeQueries({ queryKey: queryKeys.providerRoot })
        queryClient.getMutationCache().clear()
      }
      previous = next
    })
    void restoreSession()
    return unsubscribe
  }, [queryClient])

  return (
    <QueryClientProvider client={queryClient}>
      <SessionContext value={session}>{children}</SessionContext>
    </QueryClientProvider>
  )
}
