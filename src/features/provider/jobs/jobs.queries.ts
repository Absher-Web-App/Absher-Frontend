import { queryOptions, useQuery } from '@tanstack/react-query'
import { useProviderAccountId } from '../useProviderAccountId.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import type { MyOffersSource } from '../offers/offers.types.ts'
import { fetchActiveJobs, findActiveJob } from './jobs.api.ts'
import { ACTIVE_REFRESH_MS } from '../../../shared/lib/refresh.ts'

export const activeJobsKey = queryKeys.providerActiveJobs

export function activeJobsOptions(providerId: string, source: MyOffersSource) {
  return queryOptions({
    queryKey: activeJobsKey(providerId),
    queryFn: ({ signal }) => fetchActiveJobs(source, signal),
    refetchInterval: query => query.state.status === 'error' ? false : ACTIVE_REFRESH_MS,
  })
}

export function useActiveJobs(source: MyOffersSource) {
  const providerId = useProviderAccountId()
  return useQuery({ ...activeJobsOptions(providerId, source), enabled: Boolean(providerId) })
}

/**
 * One job by post ID, read from the same cached list (no extra request).
 * Resolves to null when the job is no longer active, e.g. the client
 * cancelled or completed it.
 */
export function useActiveJob(postId: string, source: MyOffersSource) {
  const providerId = useProviderAccountId()
  return useQuery({
    ...activeJobsOptions(providerId, source),
    enabled: Boolean(providerId),
    select: result => findActiveJob(result, postId),
  })
}
