import { appConfig } from '../../../app/config'
import { authenticatedRequest } from '../../auth/session'
import { providerRequestGuard } from '../providerSession'
import { feedFiltersSchema, type FeedFilters } from './feedFilters.schema'
import { parseCursorFeedPage, parseOpenPostsPage } from './feed.types'

export const usesMockFeed = import.meta.env.DEV && appConfig.useMockApi
export const MAX_FEED_LIMIT = 50

export async function getOpenPosts(accountId: string, input: FeedFilters, signal: AbortSignal, cursor: string | null = null) {
  const checkSession = providerRequestGuard(accountId)
  const filters = feedFiltersSchema.parse(input)
  if (usesMockFeed) {
    const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
    checkSession()
    const response = await getProviderDatabase(accountId).getPosts(filters, signal)
    signal.throwIfAborted()
    checkSession()
    return parseOpenPostsPage(response, filters)
  }
  const limit = Math.min(filters.pageSize, MAX_FEED_LIMIT)
  const query = new URLSearchParams({ limit: String(limit) })
  for (const key of ['categoryId', 'city', 'timingType', 'maxPrice'] as const) {
    if (filters[key]) query.set(key, filters[key])
  }
  if (cursor) query.set('cursor', cursor)
  const response = await authenticatedRequest<unknown>(`/posts?${query}`, { signal })
  signal.throwIfAborted()
  checkSession()
  return parseCursorFeedPage(response, limit, cursor, filters.area)
}
