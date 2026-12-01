import { appConfig } from '../../../app/config'
import { authenticatedRequest } from '../../auth/session'
import { providerRequestGuard } from '../providerSession'
import { feedFiltersSchema, feedSearchParams, type FeedFilters } from './feedFilters.schema'
import { parseOpenPostsPage } from './feed.types'

export async function getOpenPosts(accountId: string, input: FeedFilters, signal: AbortSignal) {
  const checkSession = providerRequestGuard(accountId)
  const filters = feedFiltersSchema.parse(input)
  let response: unknown
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
    checkSession()
    response = await getProviderDatabase(accountId).getPosts(filters, signal)
  } else {
    // Provisional camelCase filters and page envelope; confirm with gateway OpenAPI.
    response = await authenticatedRequest<unknown>(`/posts?${feedSearchParams(filters)}`, { signal })
  }
  signal.throwIfAborted()
  checkSession()
  return parseOpenPostsPage(response, filters)
}
