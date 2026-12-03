import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, useSyncExternalStore, type PropsWithChildren } from 'react'
import { getSession, restoreSession, subscribeSession } from '../../features/auth/session'
import { installContactPrivacy } from '../../features/provider/jobs/contact-privacy'
import { RealtimeProvider } from '../../features/realtime/RealtimeProvider'
import { installClientContactPrivacy } from '../../features/client/jobs/contact-privacy'
import { ApiError } from '../../shared/api/apiError'
import { SessionContext } from './session'
import { subscribeSessionCache } from './sessionCache'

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
  useEffect(() => installClientContactPrivacy(queryClient), [queryClient])

  useEffect(() => {
    const unsubscribe = subscribeSessionCache(queryClient)
    void restoreSession()
    return unsubscribe
  }, [queryClient])

  return (
    <QueryClientProvider client={queryClient}>
      <SessionContext value={session}>
        <RealtimeProvider>{children}</RealtimeProvider>
      </SessionContext>
    </QueryClientProvider>
  )
}
