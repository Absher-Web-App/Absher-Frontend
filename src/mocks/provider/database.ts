import { mockCategories } from '../categories.ts'
import { mockDelay } from '../mockDelay.ts'
import { ApiError } from '../../shared/api/apiError.ts'
import { feedFiltersSchema, priceMinorUnits, type FeedFilters } from '../../features/provider/feed/feedFilters.schema.ts'
import { isOpenPost, type PublicPost } from '../../features/provider/feed/feed.types.ts'
import type { ProviderProfile } from '../../features/provider/profile/profile.types.ts'
import { profileUpdateSchema, type ProfileUpdate } from '../../features/provider/profile/profile.schema.ts'
import { createOfferSchema, type SubmitOfferInput } from '../../features/provider/offers/offer.schema.ts'
import { offerBlockReason } from '../../features/provider/offers/offer.rules.ts'
import type { ProviderOfferSummary } from '../../features/provider/offers/offers.types.ts'
import { providerScenarios, type ProviderScenario } from './scenarios.ts'

export function createProviderDatabase(profileId: string, now = Date.now()) {
  let disposed = false
  const offers: ProviderOfferSummary[] = []
  let suspended = false
  let scenario: ProviderScenario = 'normal'
  let revision = 0
  let rateLimitUntil = 0
  let profile: ProviderProfile = {
    id: profileId, displayName: 'Demo provider', city: 'Riyadh', photoUrl: null,
    bio: 'Available for local service requests.', avgRating: null, completedJobsCount: 0,
  }
  const posts: PublicPost[] = Array.from({ length: 28 }, (_, index) => {
    const category = mockCategories[index % mockCategories.length]
    const asap = index >= 26
    return {
      id: `open-post-${index + 1}`, category: { id: category.id, nameEn: category.nameEn },
      description: 'Development sample service request.', city: index % 2 ? 'Jeddah' : 'Riyadh',
      area: index % 3 ? 'Central' : 'North', maxPrice: `${50 + index * 5}.00`,
      timingType: asap ? 'asap' : 'scheduled',
      expiresAt: asap ? new Date(now + 60 * 60 * 1000).toISOString() : null,
      scheduledAt: asap ? null : new Date(now + 24 * 60 * 60 * 1000).toISOString(),
      status: 'open', offersCount: index % 4,
    }
  })
  posts.push(
    { ...posts[26], id: 'expired-post', expiresAt: new Date(now - 1000).toISOString() },
    { ...posts[0], id: 'assigned-post', status: 'assigned' },
  )
  const initialPosts = structuredClone(posts)
  const initialProfile = { ...profile }
  function check() { if (disposed) throw new DOMException('The session changed.', 'AbortError') }
  async function wait(signal?: AbortSignal) {
    check()
    const started = revision
    await mockDelay(signal)
    check()
    if (started !== revision) throw new DOMException('The scenario changed.', 'AbortError')
  }
  function failure(status: number): never {
    throw new ApiError('Development scenario request failed.', { kind: 'http', status, body: undefined, retryAfter: null })
  }
  function readPost(postId: string) {
    const post = posts.find(item => item.id === postId)
    if (!post) throw new ApiError('Post unavailable.', { kind: 'http', status: 404, body: undefined, retryAfter: null })
    return post
  }
  function eligibility(postId: string) {
    const offer = offers.findLast(item => item.postId === postId)
    return { suspended, existingOffer: offer ? { ...offer } : null }
  }

  return {
    dispose() { disposed = true },
    setScenario(next: ProviderScenario) {
      check()
      if (!Object.hasOwn(providerScenarios, next)) throw new Error('Unknown Provider scenario.')
      revision++
      scenario = next
      posts.splice(0, posts.length, ...structuredClone(initialPosts))
      offers.length = 0
      profile = { ...initialProfile }
      suspended = next === 'suspended'
      rateLimitUntil = 0
      if (['duplicate', 'cancelled', 'rejected'].includes(next)) {
        offers.push({ id: 'scenario-offer', postId: 'open-post-1', offeredPrice: '25.00',
          status: next === 'duplicate' ? 'pending' : next === 'cancelled' ? 'cancelled' : 'rejected' })
        readPost('open-post-1').offersCount = 1
      }
      if (next === 'expired') Object.assign(readPost('open-post-1'), { timingType: 'asap', expiresAt: new Date(Date.now() - 1000).toISOString(), scheduledAt: null })
    },
    async getPost(postId: string, signal: AbortSignal) {
      await wait(signal)
      if (scenario === 'detailError') failure(503)
      const post = readPost(postId)
      return { ...post, category: { ...post.category } }
    },
    async getOfferEligibility(postId: string, signal: AbortSignal) {
      await wait(signal)
      readPost(postId)
      return eligibility(postId)
    },
    async submitOffer(postId: string, input: SubmitOfferInput) {
      await wait()
      const post = readPost(postId)
      if (scenario === 'conflict') post.status = 'assigned'
      if (scenario === 'suspendOnSubmit') suspended = true
      if (scenario === 'rateLimit' && (rateLimitUntil === 0 || Date.now() < rateLimitUntil)) {
        if (rateLimitUntil === 0) rateLimitUntil = Date.now() + 1000
        throw new ApiError('Rate limited.', { kind: 'http', status: 429, body: undefined, retryAfter: String(Math.ceil((rateLimitUntil - Date.now()) / 1000)) })
      }
      const reason = offerBlockReason(post, eligibility(postId))
      if (reason) throw new ApiError(reason, { kind: 'http', status: suspended ? 403 : 409, body: undefined, retryAfter: null })
      const payload = createOfferSchema(post.maxPrice).parse(input)
      const offer: ProviderOfferSummary = { id: crypto.randomUUID(), postId, ...payload, status: 'pending' }
      offers.push(offer)
      post.offersCount++
      if (scenario === 'lostResponse') throw new ApiError('The response was lost.', { kind: 'network' })
      return { ...offer, post: { ...post, category: { ...post.category } } }
    },
    async getProfile(signal: AbortSignal) { await wait(signal); if (scenario === 'profileError') failure(503); return { ...profile } },
    async updateProfile(input: ProfileUpdate) {
      const { bio } = profileUpdateSchema.parse(input)
      await wait()
      profile = { ...profile, bio }
    },
    async getPosts(input: FeedFilters, signal: AbortSignal) {
      const filters = feedFiltersSchema.parse(input)
      await wait(signal)
      if (scenario === 'feedError') failure(503)
      if (scenario === 'empty') return { items: [], page: filters.page, pageSize: filters.pageSize, total: 0 }
      // Apply eligibility and all filters before pagination, just as the server must.
      const matching = posts.filter(post => isOpenPost(post) &&
        (!filters.categoryId || post.category.id === filters.categoryId) &&
        (!filters.city || post.city.toLowerCase() === filters.city.toLowerCase()) &&
        (!filters.area || post.area.toLowerCase() === filters.area.toLowerCase()) &&
        (!filters.timingType || post.timingType === filters.timingType) &&
        (!filters.maxPrice || priceMinorUnits(post.maxPrice) <= priceMinorUnits(filters.maxPrice)))
      const offset = (filters.page - 1) * filters.pageSize
      return { items: matching.slice(offset, offset + filters.pageSize).map(post => ({ ...post, category: { ...post.category } })),
        page: filters.page, pageSize: filters.pageSize, total: matching.length }
    },
  }
}
