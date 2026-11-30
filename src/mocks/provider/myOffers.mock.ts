import { mockDelay } from '../mockDelay.ts'
import { ApiError } from '../../shared/api/apiError.ts'
import { activeJobStatuses } from '../../features/provider/offers/offers.types.ts'
import type { MyOffer, MyOffersSource } from '../../features/provider/offers/offers.types.ts'
import { jobActionRules, type JobAction } from '../../features/provider/jobs/jobs.rules.ts'
import type { JobActionSource } from '../../features/provider/jobs/jobs.types.ts'
import type { EarningsSource } from '../../features/provider/earnings/earnings.types.ts'
import { earningsPage, refundFull, release, seedPayments, split, type MockPayment } from './earnings.mock.ts'

const delivery = { id: 'delivery', nameEn: 'Delivery' }
const carWash = { id: 'car-wash', nameEn: 'Car Wash' }
const queue = { id: 'queue-waiting', nameEn: 'Queue Waiting' }

function post(id: string, status: MyOffer['post']['status'], category = delivery): MyOffer['post'] {
  return {
    id, status, category,
    description: `Mock ${category.nameEn.toLowerCase()} request`,
    city: 'Riyadh', area: 'Al Olaya', maxPrice: 200,
    timingType: 'asap', expiresAt: '2026-12-31T18:00:00Z', scheduledAt: null,
  }
}

// Obviously fake contact data only; never put real numbers in fixtures.
const fakeContact = { phone: '0500000000', exactAddress: 'Mock building 1', latitude: 24.7136, longitude: 46.6753 }
// International phone format and no coordinates, to show the contact card handles both.
const fakeAddressOnlyContact = { phone: '+966 50 000 0000', exactAddress: 'Mock tower 2, Mock street', latitude: null, longitude: null }

/** Newest first, matching the expected backend order (created_at DESC, id DESC). */
export const mockMyOffers: readonly MyOffer[] = [
  { id: 'my-offer-1', offeredPrice: 150, status: 'pending', createdAt: '2026-11-30T10:00:00Z', post: post('mock-post-1', 'open'), clientContact: null },
  { id: 'my-offer-2', offeredPrice: 180, status: 'accepted', createdAt: '2026-11-29T10:00:00Z', post: post('mock-post-2', 'assigned', carWash), clientContact: fakeContact },
  { id: 'my-offer-3', offeredPrice: 90, status: 'accepted', createdAt: '2026-11-28T10:00:00Z', post: post('mock-post-3', 'on_the_way', queue), clientContact: fakeAddressOnlyContact },
  { id: 'my-offer-4', offeredPrice: 120, status: 'rejected', createdAt: '2026-11-27T10:00:00Z', post: post('mock-post-4', 'assigned'), clientContact: null },
  { id: 'my-offer-5', offeredPrice: 110, status: 'cancelled', createdAt: '2026-11-26T10:00:00Z', post: post('mock-post-5', 'open', carWash), clientContact: null },
  { id: 'my-offer-6', offeredPrice: 160, status: 'accepted', createdAt: '2026-11-25T10:00:00Z', post: post('mock-post-6', 'completed'), clientContact: null },
  { id: 'my-offer-7', offeredPrice: 70, status: 'pending', createdAt: '2026-11-24T10:00:00Z', post: { ...post('mock-post-7', 'open', queue), expiresAt: '2026-11-24T12:00:00Z' }, clientContact: null },
  { id: 'my-offer-8', offeredPrice: 140, status: 'accepted', createdAt: '2026-11-23T10:00:00Z', post: post('mock-post-8', 'in_progress', carWash), clientContact: fakeContact },
  { id: 'my-offer-9', offeredPrice: 100, status: 'withdrawn', createdAt: '2026-11-22T10:00:00Z', post: post('mock-post-9', 'open'), clientContact: null },
]

/** Paginates a fixture list the way GET /v1/offers/mine is expected to. */
export function createMockMyOffersSource(offers: readonly MyOffer[] = mockMyOffers): MyOffersSource {
  return async ({ page, pageSize }, signal) => {
    await mockDelay(signal)
    const start = (page - 1) * pageSize
    return { items: structuredClone(offers.slice(start, start + pageSize)), page, pageSize, total: offers.length }
  }
}

/**
 * 120 offers: mostly old rejected ones, with active jobs only at positions 60
 * and 110, so finding them requires reading pages 2 and 3 at pageSize 50.
 */
export const mockLargeAccountOffers: readonly MyOffer[] = Array.from({ length: 120 }, (_, index) => {
  const n = index + 1
  const createdAt = new Date(Date.UTC(2026, 10, 30) - n * 3_600_000).toISOString()
  if (n === 60) return { id: `bulk-offer-${n}`, offeredPrice: 130, status: 'accepted', createdAt, post: { ...post(`bulk-post-${n}`, 'assigned', carWash), timingType: 'scheduled', expiresAt: null, scheduledAt: '2026-12-15T09:00:00Z' }, clientContact: fakeContact }
  if (n === 110) return { id: `bulk-offer-${n}`, offeredPrice: 95, status: 'accepted', createdAt, post: post(`bulk-post-${n}`, 'on_the_way', queue), clientContact: fakeContact }
  return { id: `bulk-offer-${n}`, offeredPrice: 80, status: 'rejected', createdAt, post: post(`bulk-post-${n}`, 'assigned'), clientContact: null }
})

/** my-offer-5 was cancelled after the provider left, so it shows a 50/50 split. */
export const mockSplitOffers = ['my-offer-5'] as const

export interface MockStoreOptions {
  /**
   * The backend applies the job action but the response never arrives
   * (network error after the write). Tests the "may not have been saved" path.
   */
  loseJobActionResponses?: boolean
  /** Queued releases settle on their own this many ms after the client completes. */
  autoSettleMs?: number
}

/** A mutable in-memory backend for provider offers, job actions and payments. */
export function createMockProviderStore(
  initial: readonly MyOffer[] = mockMyOffers,
  splitOffers: readonly string[] = mockSplitOffers,
  options: MockStoreOptions = {},
) {
  let offers = structuredClone(initial) as MyOffer[]
  let payments: MockPayment[] = seedPayments(initial, splitOffers)
  const now = () => new Date().toISOString()
  const settle = (offerId: string, settleFn: (p: MockPayment, at: string) => MockPayment) => {
    payments = payments.map(p => p.offerId === offerId && p.status === 'held' ? settleFn(p, now()) : p)
  }
  const httpError = (status: number) => new ApiError(`Mock gateway returned HTTP ${status}.`, {
    kind: 'http', status, body: undefined, retryAfter: null,
  })
  const acceptedOfferFor = (postId: string) =>
    offers.find(offer => offer.status === 'accepted' && offer.post.id === postId)

  const store = {
    fetchOffers: ((params, signal) => createMockMyOffersSource(offers)(params, signal)) satisfies MyOffersSource,

    fetchEarnings: (async (params, signal) => {
      await mockDelay(signal)
      return earningsPage(payments, offers, params)
    }) satisfies EarningsSource,

    /**
     * 404 if this provider never offered on the post; 409 if they did but the
     * job is no longer theirs or is in another state. (Real status codes for
     * these cases are pending backend confirmation; the UI refetches on all.)
     */
    async performJobAction(postId: string, action: JobAction) {
      await mockDelay()
      if (!offers.some(offer => offer.post.id === postId)) throw httpError(404)
      const offer = acceptedOfferFor(postId)
      const rule = jobActionRules[action]
      if (!offer || offer.post.status !== rule.from) throw httpError(409)
      offer.post.status = rule.to
      if (options.loseJobActionResponses) {
        throw new ApiError('Could not reach the API gateway.', { kind: 'network' })
      }
    },

    /**
     * Client used cancel-and-reopen elsewhere: offer cancelled, post open, contact hidden.
     * Refused once the job is in progress, like the backend's cancel lock (409).
     */
    simulateClientCancel(postId: string): 'cancelled' | 'locked' | false {
      const offer = acceptedOfferFor(postId)
      if (!offer || !(activeJobStatuses as readonly string[]).includes(offer.post.status)) return false
      if (offer.post.status === 'in_progress') return 'locked'
      // Two-tier settlement: full refund before departure, 50/50 after.
      settle(offer.id, offer.post.status === 'on_the_way' ? split : refundFull)
      offer.status = 'cancelled'
      offer.post.status = 'open'
      offer.clientContact = null
      return 'cancelled'
    },

    /**
     * Client marked the job done elsewhere. The release is queued, like the
     * backend's async settlement: the payment stays held until settleQueuedReleases().
     */
    simulateClientComplete(postId: string) {
      const offer = acceptedOfferFor(postId)
      if (!offer || !(activeJobStatuses as readonly string[]).includes(offer.post.status)) return false
      offer.post.status = 'completed'
      offer.clientContact = null
      if (options.autoSettleMs !== undefined) {
        globalThis.setTimeout(() => { store.settleQueuedReleases() }, options.autoSettleMs)
      }
      return true
    },

    /** The backend worker releases held payments of completed jobs. Returns how many. */
    settleQueuedReleases() {
      const queued = offers.filter(offer => offer.post.status === 'completed' && payments.some(p => p.offerId === offer.id && p.status === 'held'))
      for (const offer of queued) settle(offer.id, release)
      return queued.length
    },

    reset() {
      offers = structuredClone(initial) as MyOffer[]
      payments = seedPayments(initial, splitOffers)
    },
  }
  return store
}
export type MockProviderStore = ReturnType<typeof createMockProviderStore>

type DemoScenario = { label: string } & ({ offers: readonly MyOffer[], options?: MockStoreOptions } | { source: MyOffersSource })

/** Browser demo scenarios for provider pages (development mock mode only). */
export const myOffersDemoScenarios = {
  normal: { label: `Normal: ${mockMyOffers.length} offers in mixed states`, offers: mockMyOffers },
  stale: {
    label: 'Stale cache: client acted elsewhere (pending on assigned post)',
    offers: [
      { ...mockMyOffers[0], post: { ...mockMyOffers[0].post, status: 'assigned' } },
      { ...mockMyOffers[1], post: { ...mockMyOffers[1].post, status: 'open' }, clientContact: null },
    ],
  },
  large: { label: 'Large account: 120 offers, active jobs on pages 2 and 3', offers: mockLargeAccountOffers },
  empty: { label: 'No offers yet', offers: [] },
  error: {
    label: 'Network failure',
    source: async (_params, signal) => {
      await mockDelay(signal)
      throw new ApiError('Could not reach the API gateway.', { kind: 'network' })
    },
  },
  invalid: {
    label: 'Malformed backend response (price sent as text)',
    source: async (params, signal) => {
      const page = await createMockMyOffersSource()(params, signal) as { items: MyOffer[] }
      return { ...page, items: page.items.map(offer => ({ ...offer, offeredPrice: offer.offeredPrice.toFixed(2) })) }
    },
  },
  lostResponse: {
    label: 'Flaky network: job actions are saved but the response is lost',
    offers: mockMyOffers,
    options: { loseJobActionResponses: true },
  },
  autoSettle: {
    label: 'Async settlement: releases settle 8 seconds after the client completes',
    offers: mockMyOffers,
    options: { autoSettleMs: 8_000 },
  },
  leaky: {
    label: 'Backend leaks client contact on every offer',
    offers: mockMyOffers.map(offer => ({ ...offer, clientContact: fakeContact, internalNote: 'leaked' })),
  },
} satisfies Record<string, DemoScenario>

export type MyOffersDemoScenario = keyof typeof myOffersDemoScenarios

// The selected scenario is shared by every provider page and survives the
// reload that switches the mock role.
const scenarioStorageKey = 'absher-mock-my-offers-scenario'

function isScenario(value: unknown): value is MyOffersDemoScenario {
  return typeof value === 'string' && Object.hasOwn(myOffersDemoScenarios, value)
}

export function getMyOffersDemoScenario(): MyOffersDemoScenario {
  try {
    const stored = globalThis.sessionStorage?.getItem(scenarioStorageKey)
    return isScenario(stored) ? stored : 'normal'
  } catch {
    return 'normal'
  }
}

export function setMyOffersDemoScenario(scenario: MyOffersDemoScenario) {
  try { globalThis.sessionStorage?.setItem(scenarioStorageKey, scenario) } catch { /* private mode */ }
}

// One store per scenario, kept in memory until reset or page reload.
const stores = new Map<MyOffersDemoScenario, MockProviderStore>()

/** The current scenario's store, or undefined for fixed-response scenarios (error, invalid). */
export function getDemoStore(): MockProviderStore | undefined {
  const key = getMyOffersDemoScenario()
  const scenario: DemoScenario = myOffersDemoScenarios[key]
  if (!('offers' in scenario)) return undefined
  let store = stores.get(key)
  if (!store) {
    store = createMockProviderStore(scenario.offers, mockSplitOffers, scenario.options)
    stores.set(key, store)
  }
  return store
}

/** Mock-mode source used by the app: delegates to the currently selected scenario. */
export const demoMyOffersSource: MyOffersSource = (params, signal) => {
  const scenario: DemoScenario = myOffersDemoScenarios[getMyOffersDemoScenario()]
  return 'source' in scenario ? scenario.source(params, signal) : getDemoStore()!.fetchOffers(params, signal)
}

/** Mock-mode GET /v1/payments/earnings for the selected scenario. */
export const demoEarningsSource: EarningsSource = async (params, signal) => {
  const key = getMyOffersDemoScenario()
  if (key === 'error') {
    await mockDelay(signal)
    throw new ApiError('Could not reach the API gateway.', { kind: 'network' })
  }
  if (key === 'invalid') {
    // NUMERIC columns are often serialised as text: "160.00" must be rejected, not guessed.
    const page = await createMockProviderStore().fetchEarnings(params, signal) as { items: { totalAmount: number }[] }
    return { ...page, items: page.items.map(item => ({ ...item, totalAmount: item.totalAmount.toFixed(2) })) }
  }
  return getDemoStore()!.fetchEarnings(params, signal)
}

export const demoJobActionSource: JobActionSource = async (postId, action) => {
  const store = getDemoStore()
  if (!store) {
    await mockDelay()
    throw new ApiError('Could not reach the API gateway.', { kind: 'network' })
  }
  return store.performJobAction(postId, action)
}
