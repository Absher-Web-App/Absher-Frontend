import { getCancellationPolicy, isExpiredAsap, validateCancellation } from '../features/client/jobs/jobs.cancel.rules.ts'
import { getClientJobActions } from '../features/client/jobs/jobs.rules.ts'
import type { CancelAndReopenSource, JobLifecyclePost } from '../features/client/jobs/jobs.types.ts'
import type {
  OfferActionSource,
  OfferSort,
  PostOffer,
  PostOffersSource,
} from '../features/client/offers/offers.types.ts'
import type {
  PaymentHistoryEntry, PaymentHistorySource, PaymentStatus,
} from '../features/client/payments/payments.types.ts'
import { validateReview } from '../features/client/reviews/reviews.schema.ts'
import type { CompleteAndRateSource } from '../features/client/reviews/reviews.types.ts'
import { mockDelay } from './mockDelay.ts'
import { mockProviderProfiles } from './providers.mock.ts'

export const mockOfferPostIds = {
  withOffers: 'post-with-offers',
  empty: 'post-without-offers',
  error: 'post-offers-error',
  expired: 'post-offers-expired',
  assignedExpired: 'job-assigned-expired-asap',
  onTheWay: 'job-on-the-way',
  cancellationConflict: 'job-cancellation-conflict',
  inProgress: 'job-in-progress',
  completed: 'job-completed',
  cancelled: 'job-cancelled',
} as const

const offers: PostOffer[] = [
  {
    id: 'offer-1',
    offeredPrice: 150,
    status: 'pending',
    provider: mockProviderProfiles.omar,
  },
  {
    id: 'offer-2',
    offeredPrice: 120,
    status: 'pending',
    provider: mockProviderProfiles.samir,
  },
  {
    id: 'offer-3',
    offeredPrice: 175,
    status: 'pending',
    provider: mockProviderProfiles.noura,
  },
  {
    id: 'offer-4',
    offeredPrice: 100,
    status: 'pending',
    provider: mockProviderProfiles.yousef,
  },
  {
    id: 'offer-5',
    offeredPrice: 160,
    status: 'rejected',
    provider: mockProviderProfiles.lina,
  },
]

const departure = {
  assignedAt: '2026-11-28T08:00:00Z',
  departedAt: '2026-11-28T08:15:00Z',
}
const workStarted = { ...departure, startedAt: '2026-11-28T08:40:00Z' }
const lifecyclePosts: Partial<Record<string, Omit<JobLifecyclePost, 'id' | 'isExpired' | 'offersCount'>>> = {
  [mockOfferPostIds.assignedExpired]: {
    status: 'assigned', timingType: 'asap', expiresAt: '2020-01-01T00:00:00Z', assignedAt: departure.assignedAt,
  },
  [mockOfferPostIds.onTheWay]: { ...departure, status: 'on_the_way' },
  [mockOfferPostIds.cancellationConflict]: { ...departure, status: 'on_the_way' },
  [mockOfferPostIds.inProgress]: { ...workStarted, status: 'in_progress' },
  [mockOfferPostIds.completed]: { ...workStarted, status: 'completed', completedAt: '2026-11-28T09:20:00Z' },
  [mockOfferPostIds.cancelled]: { status: 'cancelled' },
}

function resolvePendingOffers(items: PostOffer[], acceptedOfferId?: string): PostOffer[] {
  return items.map((offer) => offer.status === 'pending'
    ? { ...offer, status: offer.id === acceptedOfferId ? 'accepted' : 'rejected' }
    : offer,
  )
}

const assignedOffers = resolvePendingOffers(offers, 'offer-1')
const cancelledOffers = resolvePendingOffers(offers)
const mockProviderPhones: Partial<Record<string, string>> = {
  'provider-1': '+1 202-555-0101',
  'provider-2': '+1 202-555-0102',
  'provider-3': '+1 202-555-0103',
}

const compareOffers: Record<OfferSort, (left: PostOffer, right: PostOffer) => number> = {
  offered_price: (left, right) => left.offeredPrice - right.offeredPrice,
  avg_rating: (left, right) => (right.provider.avgRating ?? -1) - (left.provider.avgRating ?? -1),
  completed_jobs_count: (left, right) =>
    right.provider.completedJobsCount - left.provider.completedJobsCount,
}

type ConfirmedSettlement = Exclude<PaymentStatus, 'held'>

export function createMockOfferScenario(initialPayments: readonly PaymentHistoryEntry[] = []) {
  const lifecycleUpdates = new Map<string, Partial<JobLifecyclePost>>()
  const offerUpdates = new Map<string, PostOffer[]>()
  const queuedSettlements = new Map<string, { offerId: string; status: ConfirmedSettlement }>()
  let snapshot: {
    status: 'open' | 'assigned'
    assignedAt?: string
    offers: PostOffer[]
    payments: PaymentHistoryEntry[]
  } = {
    status: 'open',
    offers,
    payments: [...initialPayments],
  }

  function readOffers(postId: string): PostOffer[] {
    const updatedOffers = offerUpdates.get(postId)
    if (updatedOffers) return updatedOffers
    if (postId === mockOfferPostIds.withOffers) return snapshot.offers
    if (postId === mockOfferPostIds.expired) return offers
    if (postId === mockOfferPostIds.cancelled) return cancelledOffers
    return lifecyclePosts[postId] ? assignedOffers : []
  }

  const fetchOffers: PostOffersSource = async ({ postId, page, pageSize, sort }, signal) => {
    await mockDelay(signal)

    if (postId === mockOfferPostIds.error) {
      throw new Error('Could not load offers. Try again.')
    }
    if (!Object.values<string>(mockOfferPostIds).includes(postId)) {
      throw new Error('Post not found.')
    }

    const postOffers = readOffers(postId)
    const sortedOffers = sort
      ? postOffers.toSorted(
          (left, right) => compareOffers[sort](left, right) || right.id.localeCompare(left.id),
        )
      : postOffers
    const start = (page - 1) * pageSize
    return { items: sortedOffers.slice(start, start + pageSize), page, pageSize, total: postOffers.length }
  }

  function readPost(postId: string): JobLifecyclePost {
    const initialProgress = postId === mockOfferPostIds.withOffers
      ? { status: snapshot.status, assignedAt: snapshot.assignedAt }
      : lifecyclePosts[postId]
    const progress = { ...initialProgress, ...lifecycleUpdates.get(postId) }
    const postOffers = readOffers(postId)
    const status = progress.status ?? 'open'
    const assignedProviderId = postOffers.find((offer) => offer.status === 'accepted')?.provider.id
    const isActive = status === 'assigned' || status === 'on_the_way' || status === 'in_progress'
    const phone = isActive && assignedProviderId ? mockProviderPhones[assignedProviderId] : undefined

    return {
      id: postId,
      ...progress,
      status,
      isExpired: postId === mockOfferPostIds.expired
        || (progress.timingType === 'asap' && Date.parse(progress.expiresAt ?? '') <= Date.now()),
      offersCount: postOffers.length,
      assignedProviderId,
      ...(phone && assignedProviderId ? { providerContact: { providerId: assignedProviderId, phone } } : {}),
    }
  }

  async function fetchPost(postId: string, signal: AbortSignal): Promise<JobLifecyclePost> {
    await mockDelay(signal)
    return readPost(postId)
  }

  const fetchPayments: PaymentHistorySource = async (signal) => {
    await mockDelay(signal)
    return snapshot.payments.map((payment) => queuedSettlements.get(payment.postId)?.offerId === payment.offerId
      ? { ...payment, settlementPending: true }
      : payment,
    )
  }

  function queueSettlement(postId: string, offer: PostOffer, status: ConfirmedSettlement) {
    if (!snapshot.payments.some((payment) => payment.postId === postId && payment.offerId === offer.id)) {
      snapshot.payments = [createHold(postId, offer), ...snapshot.payments]
    }
    queuedSettlements.set(postId, { offerId: offer.id, status })
  }

  function createHold(postId: string, offer: PostOffer): PaymentHistoryEntry {
    return {
      postId, offerId: offer.id, amount: offer.offeredPrice, status: 'held', heldAt: new Date().toISOString(),
    }
  }

  const cancelAndReopen: CancelAndReopenSource = async (postId, request) => {
    await mockDelay()
    const post = readPost(postId)

    if (postId === mockOfferPostIds.cancellationConflict && post.status === 'on_the_way') {
      lifecycleUpdates.set(postId, { ...workStarted, status: 'in_progress' })
      throw Object.assign(new Error('The provider started working.'), { status: 409 })
    }

    const policy = getCancellationPolicy(post)
    const postOffers = readOffers(postId)
    const acceptedOffer = postOffers.find((offer) => offer.status === 'accepted')
    if (!policy || !acceptedOffer) {
      throw Object.assign(new Error('The job can no longer be cancelled.'), { status: 409 })
    }

    const input = validateCancellation(post, request)
    const closes = isExpiredAsap(post) && !input.newExpiresAt
    lifecycleUpdates.set(postId, {
      status: closes ? 'cancelled' : 'open',
      assignedAt: null,
      departedAt: null,
      expiresAt: input.newExpiresAt ?? post.expiresAt,
    })
    offerUpdates.set(postId, postOffers.map((offer) =>
      offer.id === acceptedOffer.id ? { ...offer, status: 'cancelled' } : offer,
    ))
    queueSettlement(postId, acceptedOffer, policy === 'fullRefund' ? 'refunded_full' : 'split_50_50')
    return readPost(postId)
  }

  const completeAndRate: CompleteAndRateSource = async (postId, input) => {
    await mockDelay()
    const post = readPost(postId)
    const offer = readOffers(postId).find((offer) => offer.status === 'accepted')
    if (!getClientJobActions(post).includes('completeAndRate') || !offer) {
      throw Object.assign(new Error('The job is no longer available for completion.'), { status: 409 })
    }

    // Validate the request without retaining private notes in the client demo.
    validateReview(input)
    lifecycleUpdates.set(postId, {
      ...lifecycleUpdates.get(postId), status: 'completed', completedAt: new Date().toISOString(),
    })
    queueSettlement(postId, offer, 'released')
    return readPost(postId)
  }

  function confirmSettlement(postId: string) {
    const settlement = queuedSettlements.get(postId)
    if (!settlement) return
    const settledAt = new Date().toISOString()
    snapshot.payments = snapshot.payments.map((payment) =>
      payment.postId === postId && payment.offerId === settlement.offerId
        ? { ...payment, status: settlement.status, settledAt }
        : payment,
    )
    queuedSettlements.delete(postId)
  }

  const submit: OfferActionSource = async (postId, { offerId, action }) => {
    await mockDelay()
    const offer = readOffers(postId).find(({ id }) => id === offerId)
    if (postId !== mockOfferPostIds.withOffers || readPost(postId).status !== 'open' || offer?.status !== 'pending') {
      throw new Error('This post or offer is no longer available for that action.')
    }

    if (action === 'decline') {
      snapshot = {
        ...snapshot,
        offers: snapshot.offers.map((current) =>
          current.id === offerId ? { ...current, status: 'rejected' } : current,
        ),
      }
      return
    }

    snapshot = {
      status: 'assigned',
      assignedAt: new Date().toISOString(),
      offers: resolvePendingOffers(snapshot.offers, offerId),
      payments: [createHold(postId, offer), ...snapshot.payments],
    }
  }

  return { fetchOffers, fetchPost, fetchPayments, cancelAndReopen, completeAndRate, confirmSettlement, submit }
}

export const mockPostOffers = createMockOfferScenario().fetchOffers
