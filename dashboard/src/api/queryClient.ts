import { QueryClient } from '@tanstack/react-query'
import { isApiError } from './errors'

/** Server-state cache. Cleared on logout / session expiry (see AuthProvider). */
export const queryClient = new QueryClient({
  defaultOptions: {
    mutations: { retry: false },
    queries: {
      // Treat fetched data as fresh for 30s to avoid redundant refetches on remount/navigation.
      staleTime: 30_000,
      // Do not retry client errors (400/401/403/404/409...); retry transient failures twice.
      retry: (failureCount, error) =>
        !(isApiError(error) && error.status >= 400 && error.status < 500) && failureCount < 2,
    },
  },
})
