import { mockCategories } from '../categories.ts'
import { mockDelay } from '../mockDelay.ts'
import { ApiError } from '../../shared/api/apiError.ts'
import { feedFiltersSchema, priceMinorUnits, type FeedFilters } from '../../features/provider/feed/feedFilters.schema.ts'
import { isOpenPost, type PublicPost } from '../../features/provider/feed/feed.types.ts'
import type { OwnProviderProfile } from '../../features/provider/profile/profile.types.ts'
import { profileUpdateSchema, type ProfileUpdate } from '../../features/provider/profile/profile.schema.ts'
import { createOfferSchema, type SubmitOfferInput } from '../../features/provider/offers/offer.schema.ts'
import { offerBlockReason } from '../../features/provider/offers/offer.rules.ts'
import type { ProviderOfferSummary } from '../../features/provider/offers/offers.types.ts'
import { createMockProviderStore, myOffersDemoScenarios, mockSplitOffers } from './myOffers.mock.ts'
import type { MyOffersParams } from '../../features/provider/offers/offers.types.ts'
import type { EarningsParams } from '../../features/provider/earnings/earnings.types.ts'
import type { JobAction } from '../../features/provider/jobs/jobs.rules.ts'
import { providerScenarios, type ProviderScenario } from './scenarios.ts'

export function createProviderDatabase(profileId: string, now = Date.now()) {
  let disposed = false
  let store = createMockProviderStore()
  let historyScenario: keyof typeof myOffersDemoScenarios = 'normal'
  let suspended = false
  let scenario: ProviderScenario = 'normal'
  let revision = 0
  let rateLimitUntil = 0
  let profile: OwnProviderProfile = {
    id: profileId, displayName: 'Demo provider', city: 'Riyadh', photoUrl: null,
    bio: 'Available for local service requests.', avgRating: null, completedJobsCount: 0,
    verification: { verificationStatus: 'unverified', hasIdDocument: false, verificationRejectionReason: null },
  }
  // Three example client requests, one card each, matching the feed design. Each is a
  // client's request that providers bid on, not a category.
  const category = (slug: string) => {
    const found = mockCategories.find(item => item.slug === slug) ?? mockCategories[0]
    return { id: found.id, nameEn: found.nameEn }
  }
  const inHours = (hours: number) => new Date(now + hours * 60 * 60 * 1000).toISOString()
  const posts: PublicPost[] = [
    {
      id: 'open-post-1', category: category('delivery'),
      description: 'توصيل طرد صغير من مكتب الشحن إلى البيت. الطرد جاهز للاستلام ومدفوع مسبقاً.',
      city: 'دمشق', area: 'المزة', maxPrice: '30.00',
      timingType: 'scheduled', expiresAt: null, scheduledAt: inHours(2),
      status: 'open', offersCount: 0,
    },
    {
      id: 'open-post-2', category: category('shopping'),
      description: 'شراء مقاضي البيت من السوبرماركت: خضار وحليب وخبز ومنظفات، وتوصيلها إلى الباب.',
      city: 'دمشق', area: 'المالكي', maxPrice: '45.00',
      timingType: 'scheduled', expiresAt: null, scheduledAt: inHours(4),
      status: 'open', offersCount: 1,
    },
    {
      id: 'open-post-3', category: category('car-wash'),
      description: 'سيارة سيدان متوقفة في مظلة المنزل، غسيل بالبخار وتنظيف داخلي مع تعطير.',
      city: 'دمشق', area: 'المزة', maxPrice: '17.00',
      timingType: 'asap', expiresAt: inHours(2), scheduledAt: null,
      status: 'open', offersCount: 2,
    },
  ]
  // Hidden from the feed; kept so detail pages can show expired and taken requests.
  posts.push(
    { ...posts[2], id: 'expired-post', expiresAt: new Date(now - 1000).toISOString() },
    { ...posts[0], id: 'assigned-post', status: 'assigned' },
  )
  const initialPosts = structuredClone(posts)
  const initialProfile = { ...profile }
  function check() { if (disposed) throw new DOMException('The session changed.', 'AbortError') }
  function checkRevision(started: number) {
    check()
    if (started !== revision) throw new DOMException('The scenario changed.', 'AbortError')
  }
  async function wait(signal?: AbortSignal) {
    check()
    const started = revision
    await mockDelay(signal)
    checkRevision(started)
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
    const offer = store.findOffer(postId)
    const existingOffer = offer ? { id: offer.id, postId, offeredPrice: offer.offeredPrice, status: offer.status } : null
    return { suspended, existingOffer }
  }

  return {
    dispose() { disposed = true },
    getScenario() { return scenario },
    getHistoryScenario() { return historyScenario },
    setHistoryScenario(next: keyof typeof myOffersDemoScenarios) {
      this.setScenario('normal')
      historyScenario = next
      const config = myOffersDemoScenarios[next]
      if ('offers' in config) store = createMockProviderStore(config.offers, mockSplitOffers, 'options' in config ? config.options : {})
    },
    async fetchOffers(params: MyOffersParams, signal: AbortSignal) {
      const config = myOffersDemoScenarios[historyScenario]
      const started = revision
      const page = await ('source' in config ? config.source(params, signal) : store.fetchOffers(params, signal))
      checkRevision(started)
      return page
    },
    async fetchEarnings(params: EarningsParams, signal: AbortSignal) {
      if (historyScenario === 'error') { await wait(signal); throw new ApiError('Could not reach the API gateway.', { kind: 'network' }) }
      const started = revision
      const page = await store.fetchEarnings(params, signal)
      checkRevision(started)
      return historyScenario === 'invalid' ? { invalid: page } : page
    },
    async performJobAction(postId: string, action: JobAction) {
      check()
      if ('source' in myOffersDemoScenarios[historyScenario]) {
        await wait()
        throw new ApiError('Could not reach the API gateway.', { kind: 'network' })
      }
      return store.performJobAction(postId, action, () => wait())
    },
    simulateAcceptance() { check(); return store.simulateAcceptance() },
    simulateClientCancel(postId: string) { check(); return store.simulateClientCancel(postId) },
    simulateClientComplete(postId: string) { check(); return store.simulateClientComplete(postId) },
    settleQueuedReleases() { check(); return store.settleQueuedReleases() },
    setScenario(next: ProviderScenario) {
      check()
      if (!Object.hasOwn(providerScenarios, next)) throw new Error('Unknown Provider scenario.')
      revision++
      scenario = next
      posts.splice(0, posts.length, ...structuredClone(initialPosts))
      historyScenario = 'normal'
      store = createMockProviderStore()
      profile = { ...initialProfile }
      suspended = next === 'suspended'
      rateLimitUntil = 0
      if (['duplicate', 'cancelled', 'rejected'].includes(next)) {
        store.recordOffer({ id: 'scenario-offer', post: readPost('open-post-1'), createdAt: new Date().toISOString(), clientContact: null, offeredPrice: '25.00',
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
      store.recordOffer({ id: offer.id, offeredPrice: offer.offeredPrice, status: offer.status,
        createdAt: new Date().toISOString(), post, clientContact: null })
      post.offersCount++
      if (scenario === 'lostResponse') throw new ApiError('The response was lost.', { kind: 'network' })
      return { ...offer, post: { ...post, category: { ...post.category } } }
    },
    async getProfile(signal: AbortSignal) {
      await wait(signal)
      if (scenario === 'profileError') failure(503)
      return { ...profile, verification: { ...profile.verification } }
    },
    async submitVerification(signal?: AbortSignal) {
      await wait(signal)
      if (suspended) failure(403)
      if (profile.verification.verificationStatus === 'verified') failure(409)
      profile = { ...profile, verification: { verificationStatus: 'pending', hasIdDocument: true, verificationRejectionReason: null } }
      return { ...profile, verification: { ...profile.verification } }
    },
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
