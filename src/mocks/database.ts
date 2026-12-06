import { getCancellationPolicy, isExpiredAsap, validateCancellation } from '../features/client/jobs/jobs.cancel.rules.ts'
import { getClientJobActions } from '../features/client/jobs/jobs.rules.ts'
import type { CancelAndReopenInput, JobLifecyclePost } from '../features/client/jobs/jobs.types.ts'
import type { OfferDecision, OfferSort, PostOffer, PostOffersParams } from '../features/client/offers/offers.types.ts'
import type { PaymentHistoryEntry, PaymentStatus } from '../features/client/payments/payments.types.ts'
import type { CreatePost } from '../features/client/posts/createPost.schema.ts'
import type { OwnedPost } from '../features/client/posts/posts.types.ts'
import type { PublicProviderProfile } from '../features/client/providers/providers.types.ts'
import { validateReview } from '../features/client/reviews/reviews.schema.ts'
import type { CompleteAndRateInput } from '../features/client/reviews/reviews.types.ts'
import { ApiError } from '../shared/api/apiError.ts'
import { mockCategories } from './categories.ts'
import { mockDelay } from './mockDelay.ts'
import { mockProviderProfiles } from './providers.mock.ts'
import { mockOfferPostIds, mockProviderPhones, sampleOffers } from './scenarios.ts'
import { parsePublicPost } from '../features/provider/feed/feed.types.ts'
import { createOfferSchema } from '../features/provider/offers/offer.schema.ts'
import type { MyOffer } from '../features/provider/offers/offers.types.ts'
import type { EarningEntry } from '../features/provider/earnings/earnings.types.ts'

type StoredPost = OwnedPost & JobLifecyclePost
type Settlement = Exclude<PaymentStatus, 'held'>

function failure(status: number, message: string): never {
  throw Object.assign(new ApiError(message, { kind: 'http', status, body: undefined, retryAfter: null }), { status })
}

/** One isolated database per session or test, shared by every feature adapter. */
export function createMockDatabase(clientId: string, initialPayments: readonly PaymentHistoryEntry[] = []) {
  const posts = new Map<string, StoredPost>()
  const publications = new Map<string, { id: string; input: string }>()
  const offersByPost = new Map<string, PostOffer[]>()
  const providers = new Map<string, PublicProviderProfile>(Object.values(mockProviderProfiles).map(profile => [profile.id, { ...profile }]))
  const payments = new Map<string, PaymentHistoryEntry>()
  const settlements = new Map<string, Settlement>()
  const offerDates = new Map<string, string>()
  let disposed = false
  const paymentKey = (postId: string, offerId: string) => `${postId}:${offerId}`
  function check() {
    if (disposed) throw new DOMException('The session changed.', 'AbortError')
  }
  async function wait(signal?: AbortSignal) { check(); await mockDelay(signal); check() }
  function rawPost(id: string) {
    check()
    const post = posts.get(id)
    if (!post || post.clientId !== clientId) failure(404, 'This post is unavailable.')
    return post
  }
  function readOffers(id: string) { rawPost(id); return offersByPost.get(id) ?? [] }
  function readPost(id: string): StoredPost {
    const post = rawPost(id)
    const offers = readOffers(id)
    const assignedProviderId = offers.find(offer => offer.status === 'accepted')?.provider.id
    const active = ['assigned', 'on_the_way', 'in_progress'].includes(post.status)
    const phone = active && assignedProviderId ? mockProviderPhones[assignedProviderId] ?? '+966500000000' : undefined
    return { ...post, offersCount: offers.filter(offer => offer.status === 'pending').length,
      acceptedAmount: offers.find(offer => offer.status === 'accepted')?.offeredPrice,
      isExpired: post.timingType === 'asap' && Date.parse(post.expiresAt ?? '') <= Date.now(), assignedProviderId,
      ...(phone && assignedProviderId ? { providerContact: { providerId: assignedProviderId, phone } } : {}),
    }
  }
  function newPost(id: string, overrides: Partial<StoredPost> = {}): StoredPost {
    const category = mockCategories.find(category => category.slug === 'delivery')!
    return { id, clientId, category: { id: category.id, nameEn: category.nameEn },
      description: 'Sample service request', city: 'Riyadh', area: 'Central',
      exactAddress: null, latitude: null, longitude: null, maxPrice: 200,
      timingType: 'scheduled', expiresAt: null, scheduledAt: '2099-01-01T12:00:00Z',
      status: 'open', isExpired: false, offersCount: 0, ...overrides,
    }
  }
  function seedOffers(postId: string, assigned = false) {
    offersByPost.set(postId, sampleOffers.map(offer => ({ id: offer.id, offeredPrice: offer.price,
      status: assigned ? (offer.id === 'offer-1' ? 'accepted' : 'rejected') : offer.status,
      provider: { ...providers.get(offer.providerId)! },
    })))
  }
  function loadScenarios() {
    check()
    const assignedAt = '2026-11-28T08:00:00Z', departedAt = '2026-11-28T08:15:00Z', startedAt = '2026-11-28T08:40:00Z'
    for (const [name, id] of Object.entries(mockOfferPostIds)) {
      if (posts.has(id)) continue
      const progress: Partial<StoredPost> = {}
      if (name === 'expired' || name === 'assignedExpired') Object.assign(progress, { timingType: 'asap', expiresAt: '2020-01-01T00:00:00Z', scheduledAt: null })
      if (name === 'assignedExpired') Object.assign(progress, { status: 'assigned', assignedAt })
      if (['onTheWay', 'cancellationConflict', 'inProgress', 'completed'].includes(name)) Object.assign(progress, { status: 'on_the_way', assignedAt, departedAt })
      if (name === 'inProgress' || name === 'completed') Object.assign(progress, { status: 'in_progress', startedAt })
      if (name === 'completed') Object.assign(progress, { status: 'completed', completedAt: '2026-11-28T09:20:00Z' })
      if (name === 'cancelled') progress.status = 'cancelled'
      posts.set(id, newPost(id, progress))
      if (name !== 'empty' && name !== 'error') seedOffers(id, progress.status !== undefined)
      if (name === 'cancelled') offersByPost.set(id, readOffers(id).map(offer => ({ ...offer, status: 'rejected' })))
    }
  }
  // Historical payments also have corresponding post and offer records.
  for (const payment of [...initialPayments].reverse()) {
    const status = payment.status === 'held' ? 'assigned' : payment.status === 'released' ? 'completed' : 'cancelled'
    posts.set(payment.postId, newPost(payment.postId, { status, assignedAt: payment.heldAt, completedAt: status === 'completed' ? payment.settledAt : null }))
    offersByPost.set(payment.postId, [{ id: payment.offerId, offeredPrice: payment.amount,
      status: status === 'cancelled' ? 'cancelled' : 'accepted', provider: { ...providers.get('provider-1')! } }])
    payments.set(paymentKey(payment.postId, payment.offerId), { ...payment })
  }
  function hold(postId: string, offer: PostOffer) {
    const key = paymentKey(postId, offer.id)
    if (!payments.has(key)) payments.set(key, { postId, offerId: offer.id, amount: offer.offeredPrice, status: 'held', heldAt: new Date().toISOString() })
    return key
  }
  const compare: Record<OfferSort, (a: PostOffer, b: PostOffer) => number> = {
    offered_price: (a, b) => a.offeredPrice - b.offeredPrice,
    avg_rating: (a, b) => (b.provider.avgRating ?? -1) - (a.provider.avgRating ?? -1),
    completed_jobs_count: (a, b) => b.provider.completedJobsCount - a.provider.completedJobsCount,
  }
  return {
    loadScenarios,
    hasPost(id: string) { check(); return posts.has(id) },
    registerProvider(profile: PublicProviderProfile) { check(); if (!providers.has(profile.id)) providers.set(profile.id, { ...profile }) },
    providerProfile(id: string) { check(); return providers.has(id) ? { ...providers.get(id)! } : null },
    updateProviderBio(id: string, bio: string | null) {
      check()
      const profile = providers.get(id)
      if (!profile) failure(404, 'Provider unavailable.')
      providers.set(id, { ...profile, bio })
    },
    publicPost(id: string) { return parsePublicPost(readPost(id), id) },
    publicPosts() { check(); return Array.from(posts.keys(), id => parsePublicPost(readPost(id), id)) },
    providerOffers(providerId: string): MyOffer[] {
      check()
      return Array.from(posts.keys()).flatMap(id => readOffers(id).filter(offer => offer.provider.id === providerId).map(offer => {
        const post = readPost(id)
        const active = offer.status === 'accepted' && ['assigned', 'on_the_way', 'in_progress'].includes(post.status)
        return { id: offer.id, offeredPrice: offer.offeredPrice.toFixed(2), status: offer.status,
          createdAt: offerDates.get(offer.id) ?? post.assignedAt ?? '2026-01-01T00:00:00Z',
          post: parsePublicPost(post, id), clientContact: active ? { phone: '+966500000001',
            exactAddress: post.exactAddress, latitude: post.latitude, longitude: post.longitude } : null }
      })).reverse()
    },
    async submitProviderOffer(postId: string, providerId: string, price: string) {
      await wait()
      const post = readPost(postId)
      const existing = readOffers(postId).find(offer => offer.provider.id === providerId && ['pending', 'accepted', 'cancelled'].includes(offer.status))
      if (post.status !== 'open' || post.isExpired || existing) failure(409, 'This request is no longer eligible for a new offer.')
      const profile = providers.get(providerId)
      if (!profile) failure(403, 'Provider unavailable.')
      const { offeredPrice } = createOfferSchema(String(post.maxPrice)).parse({ offeredPrice: price })
      const offer: PostOffer = { id: crypto.randomUUID(), offeredPrice: Number(offeredPrice), status: 'pending', provider: { ...profile } }
      offersByPost.set(postId, [...readOffers(postId), offer])
      offerDates.set(offer.id, new Date().toISOString())
      return { id: offer.id, postId, offeredPrice, status: offer.status, post: parsePublicPost(readPost(postId), postId) }
    },
    async performProviderAction(postId: string, providerId: string, action: 'depart' | 'start') {
      await wait()
      const post = rawPost(postId)
      const offer = readOffers(postId).find(item => item.provider.id === providerId && item.status === 'accepted')
      if (!offer || post.status !== (action === 'depart' ? 'assigned' : 'on_the_way')) failure(409, 'This job changed.')
      posts.set(postId, { ...post, status: action === 'depart' ? 'on_the_way' : 'in_progress',
        [action === 'depart' ? 'departedAt' : 'startedAt']: new Date().toISOString() })
    },
    providerEarnings(providerId: string): EarningEntry[] {
      check()
      return Array.from(payments.entries()).filter(([, payment]) => readOffers(payment.postId).some(offer => offer.id === payment.offerId && offer.provider.id === providerId))
        .map(([id, payment]) => {
          // Demo backend only: the example fee is 10%; real fees come from the gateway.
          const cents = Math.round(payment.amount * 100)
          const fee = payment.status === 'released' ? Math.round(cents * 0.1) : 0
          const payout = payment.status === 'released' ? cents - fee : payment.status === 'split_50_50' ? Math.round(cents / 2) : 0
          return { id, postId: payment.postId, offerId: payment.offerId, status: payment.status, totalAmount: payment.amount,
            providerPayoutAmount: payout / 100, platformFeeAmount: fee / 100,
            clientRefundAmount: payment.status === 'refunded_full' ? payment.amount : payment.status === 'split_50_50' ? (cents - payout) / 100 : 0,
            heldAt: payment.heldAt!, settledAt: payment.settledAt ?? null, settlementPending: settlements.has(id), postStatus: rawPost(payment.postId).status }
        }).reverse()
    },
    dispose() { disposed = true; posts.clear(); publications.clear(); offersByPost.clear(); payments.clear(); settlements.clear() },
    createPost(draft: CreatePost, publicationKey?: string) {
      check()
      const input = JSON.stringify(draft)
      const existing = publicationKey ? publications.get(publicationKey) : undefined
      if (existing) {
        if (existing.input !== input) failure(409, 'Idempotency-Key already used with different post parameters')
        return { id: existing.id }
      }
      const category = mockCategories.find(item => item.id === draft.categoryId && item.isActive)
      if (!category) failure(400, 'Choose an available category.')
      const id = crypto.randomUUID()
      posts.set(id, newPost(id, { category: { id: category.id, nameEn: category.nameEn }, description: draft.description,
        city: draft.city, area: draft.area, exactAddress: draft.exact_address, latitude: draft.latitude, longitude: draft.longitude,
        maxPrice: draft.max_price, timingType: draft.timing_type, expiresAt: draft.expires_at, scheduledAt: draft.scheduled_at }))
      if (publicationKey) publications.set(publicationKey, { id, input })
      return { id }
    },
    getPost: readPost,
    listPosts() { check(); return Array.from(posts.keys(), readPost).reverse() },
    /** Jobs with an accepted offer: each one has a client–provider chat. */
    chatJobs() {
      check()
      return Array.from(posts.keys()).flatMap(id => {
        const offer = readOffers(id).find(item => item.status === 'accepted')
        return offer ? [{ post: readPost(id), offer: { ...offer, provider: { ...offer.provider } } }] : []
      })
    },
    cancelPost(id: string) {
      const post = rawPost(id)
      if (post.status !== 'open') failure(409, 'Only open posts can be cancelled.')
      posts.set(id, { ...post, status: 'cancelled' })
      offersByPost.set(id, readOffers(id).map(offer => offer.status === 'pending' ? { ...offer, status: 'rejected' } : offer))
    },
    addOffers(id: string) {
      const post = readPost(id)
      if (post.status !== 'open' || post.isExpired) failure(409, 'This post is not accepting offers.')
      const existing = readOffers(id)
      const additions = sampleOffers.map(offer => ({ id: `${id}-offer-${existing.length + Number(offer.id.split('-')[1])}`,
        offeredPrice: Math.min(offer.price, post.maxPrice), status: offer.status, provider: { ...providers.get(offer.providerId)! } }))
      offersByPost.set(id, [...existing, ...additions])
    },
    advanceJob(id: string, status: 'on_the_way' | 'in_progress') {
      const post = rawPost(id)
      if ((status === 'on_the_way' && post.status !== 'assigned') || (status === 'in_progress' && post.status !== 'on_the_way')) failure(409, 'The job changed.')
      posts.set(id, { ...post, status, [status === 'on_the_way' ? 'departedAt' : 'startedAt']: new Date().toISOString() })
    },
    async fetchPost(id: string, signal: AbortSignal) { await wait(signal); return readPost(id) },
    async fetchOffers({ postId, page, pageSize, sort }: PostOffersParams, signal: AbortSignal) {
      await wait(signal)
      if (postId === mockOfferPostIds.error) throw new Error('Could not load offers. Try again.')
      const offers = readOffers(postId).map(offer => ({ ...offer, provider: { ...providers.get(offer.provider.id)! } }))
      const sorted = sort ? offers.toSorted((a, b) => compare[sort](a, b) || b.id.localeCompare(a.id)) : offers
      return { items: sorted.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: offers.length }
    },
    async fetchProvider(id: string, signal: AbortSignal) {
      await wait(signal)
      if (id === 'provider-error') throw new Error('Could not load provider profile.')
      const profile = providers.get(id)
      return profile ? { ...profile } : null
    },
    async fetchPayments(signal: AbortSignal) {
      await wait(signal)
      return Array.from(payments.entries()).reverse().map(([key, payment]) => ({ ...payment, ...(settlements.has(key) ? { settlementPending: true } : {}) }))
    },
    async submit(postId: string, { offerId, action }: OfferDecision) {
      await wait()
      const post = readPost(postId), offers = readOffers(postId)
      const offer = offers.find(item => item.id === offerId)
      if (post.status !== 'open' || post.isExpired || offer?.status !== 'pending') failure(409, 'This post or offer is no longer available for that action.')
      offersByPost.set(postId, offers.map(item => item.status !== 'pending' ? item : { ...item,
        status: item.id === offerId ? (action === 'accept' ? 'accepted' : 'rejected') : action === 'accept' ? 'rejected' : 'pending' }))
      if (action === 'accept') {
        posts.set(postId, { ...rawPost(postId), status: 'assigned', assignedAt: new Date().toISOString(), departedAt: null, startedAt: null, completedAt: null })
        hold(postId, offer)
      }
    },
    async cancelAndReopen(postId: string, request: CancelAndReopenInput) {
      await wait()
      const post = readPost(postId)
      if (postId === mockOfferPostIds.cancellationConflict && post.status === 'on_the_way') {
        posts.set(postId, { ...rawPost(postId), status: 'in_progress', startedAt: new Date().toISOString() })
        failure(409, 'The provider started working.')
      }
      const policy = getCancellationPolicy(post), offer = readOffers(postId).find(item => item.status === 'accepted')
      if (!policy || !offer) failure(409, 'The job can no longer be cancelled.')
      const input = validateCancellation(post, request)
      posts.set(postId, { ...rawPost(postId), status: isExpiredAsap(post) && !input.newExpiresAt ? 'cancelled' : 'open',
        assignedAt: null, departedAt: null, startedAt: null, completedAt: null, expiresAt: input.newExpiresAt ?? post.expiresAt })
      offersByPost.set(postId, readOffers(postId).map(item => item.id === offer.id ? { ...item, status: 'cancelled' } : item))
      settlements.set(hold(postId, offer), policy === 'fullRefund' ? 'refunded_full' : 'split_50_50')
      return readPost(postId)
    },
    async completeAndRate(postId: string, input: CompleteAndRateInput) {
      await wait()
      const post = readPost(postId), offer = readOffers(postId).find(item => item.status === 'accepted')
      if (!getClientJobActions(post).includes('completeAndRate') || !offer) failure(409, 'The job is no longer available for completion.')
      const { rating } = validateReview(input)
      posts.set(postId, { ...rawPost(postId), status: 'completed', completedAt: new Date().toISOString() })
      const provider = providers.get(offer.provider.id)!
      // Development simulation uses completed jobs as the historical rating count.
      const count = provider.avgRating === null ? 0 : provider.completedJobsCount
      providers.set(provider.id, { ...provider, completedJobsCount: provider.completedJobsCount + 1,
        avgRating: Math.round((((provider.avgRating ?? 0) * count + rating) / (count + 1)) * 100) / 100 })
      settlements.set(hold(postId, offer), 'released')
      return readPost(postId)
    },
    confirmSettlement(postId: string) {
      rawPost(postId)
      for (const [key, status] of settlements) {
        const payment = payments.get(key)!
        if (payment.postId !== postId) continue
        payments.set(key, { ...payment, status, settledAt: new Date().toISOString() })
        settlements.delete(key)
      }
    },
  }
}

export type MockDatabase = ReturnType<typeof createMockDatabase>
