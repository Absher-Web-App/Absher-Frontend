import { queryOptions, useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { useProviderAccountId } from '../useProviderAccountId'
import { feedFiltersSchema, type FeedFilters } from './feedFilters.schema'
import { getOpenPosts } from './feed.api'

export function openPostsOptions(accountId: string, input: FeedFilters, cursor: string | null = null) {
  const filters = feedFiltersSchema.parse(input)
  return queryOptions({
    queryKey: [...queryKeys.providerAccount(accountId), 'feed', filters, cursor] as const,
    enabled: Boolean(accountId),
    queryFn: ({ signal }) => getOpenPosts(accountId, filters, signal, cursor),
    refetchOnWindowFocus: true,
  })
}

export function useOpenPosts(filters: FeedFilters, cursor: string | null) {
  return useQuery(openPostsOptions(useProviderAccountId(), filters, cursor))
}
