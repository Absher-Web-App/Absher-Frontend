import { offerSortKeys } from './offers.types.ts'
import type {
  OfferActionSource,
  PostOffersPage,
  PostOffersParams,
  PostOffersSource,
} from './offers.types.ts'

export function createOfferActionSource(post: (path: string) => Promise<unknown>): OfferActionSource {
  return async (postId, { offerId, action }) => {
    await post(`/posts/${encodeURIComponent(postId)}/offers/${encodeURIComponent(offerId)}/${action}`)
  }
}

export async function fetchPostOffers(
  source: PostOffersSource,
  params: PostOffersParams,
  signal: AbortSignal,
): Promise<PostOffersPage> {
  const { postId, page, pageSize, sort } = params
  if (!postId.trim()) {
    throw new Error('A post ID is required.')
  }
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new RangeError('The page must be a positive integer.')
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50) {
    throw new RangeError('The page size must be between 1 and 50.')
  }
  if (sort !== undefined && !offerSortKeys.includes(sort)) {
    throw new RangeError('Unsupported offer sort key.')
  }

  const result = await source(params, signal)

  // TypeScript does not remove extra runtime fields. Copy only public fields
  // before returning data to TanStack Query's cache.
  return {
    page: result.page,
    pageSize: result.pageSize,
    total: result.total,
    items: result.items.map(({ id, offeredPrice, status, provider }) => ({
      id,
      offeredPrice,
      status,
      provider: {
        id: provider.id,
        displayName: provider.displayName,
        ...(provider.photoUrl !== undefined && { photoUrl: provider.photoUrl }),
        avgRating: provider.avgRating,
        completedJobsCount: provider.completedJobsCount,
      },
    })),
  }
}
