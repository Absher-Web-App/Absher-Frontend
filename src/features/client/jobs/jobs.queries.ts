import { queryOptions } from '@tanstack/react-query'
import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { sanitizeJobDetails } from './jobs.contact.ts'
import type { JobDetailsSource, JobLifecyclePost } from './jobs.types.ts'
import { ACTIVE_REFRESH_MS, needsActiveRefresh } from '../../../shared/lib/refresh.ts'

export function jobLifecycleMutationKey(queryKey: QueryKey) {
  return [...queryKey, 'lifecycle-action'] as const
}

export function jobDetailsOptions(queryKey: QueryKey, postId: string, source: JobDetailsSource) {
  return queryOptions<JobLifecyclePost>({
    queryKey,
    gcTime: 0,
    meta: { sensitive: true },
    refetchInterval: query => query.state.status !== 'error' && query.state.data && needsActiveRefresh(query.state.data.status) ? ACTIVE_REFRESH_MS : false,
    queryFn: async ({ signal }) => {
      const post = await source(postId, signal)
      if (post.id !== postId) {
        throw new Error('Job details did not match the requested post.')
      }
      return sanitizeJobDetails(post)
    },
  })
}

// Use a confirmed server response to replace stale details after a status change.
export async function replaceJobDetails(client: QueryClient, queryKey: QueryKey, post: JobLifecyclePost) {
  const currentQuery = client.getQueryCache().find({ queryKey, exact: true })
  await client.cancelQueries({ queryKey, exact: true })
  if (currentQuery && client.getQueryCache().find({ queryKey, exact: true }) === currentQuery) {
    client.setQueryData(queryKey, sanitizeJobDetails(post))
  }
}
