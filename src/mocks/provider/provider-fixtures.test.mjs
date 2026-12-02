import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError } from '../../shared/api/apiError.ts'
import { fetchEarnings } from '../../features/provider/earnings/earnings.api.ts'
import { fetchActiveJobs } from '../../features/provider/jobs/jobs.api.ts'
import { fetchMyOffers } from '../../features/provider/offers/my-offers.api.ts'
import { canSeeClientContact } from '../../features/provider/offers/my-offers.api.ts'
import { seedPayments } from './earnings.mock.ts'
import {
  createMockProviderStore,
  mockLargeAccountOffers,
  mockMyOffers,
  mockSplitOffers,
  myOffersDemoScenarios,
} from './myOffers.mock.ts'

const signal = new AbortController().signal
const all = { page: 1, pageSize: 50 }

test('offer fixtures have unique IDs and one offer per post', () => {
  for (const offers of [mockMyOffers, mockLargeAccountOffers]) {
    assert.equal(new Set(offers.map(o => o.id)).size, offers.length)
    assert.equal(new Set(offers.map(o => o.post.id)).size, offers.length)
  }
})

test('fixtures only put contact on accepted active jobs, and only obviously fake values', () => {
  for (const offer of [...mockMyOffers, ...mockLargeAccountOffers]) {
    if (!canSeeClientContact(offer.status, offer.post.status)) assert.equal(offer.clientContact, null, offer.id)
    if (offer.clientContact) assert.match(offer.clientContact.phone.replace(/\D/g, ''), /^(966)?0?50+$/, offer.id)
  }
})

test('every seeded payment matches an accepted or cancelled offer and its price', () => {
  const offers = new Map(mockMyOffers.map(o => [o.id, o]))
  const payments = seedPayments(mockMyOffers, mockSplitOffers)
  assert.equal(new Set(payments.map(p => p.id)).size, payments.length)
  for (const payment of payments) {
    const offer = offers.get(payment.offerId)
    assert.ok(offer, payment.id)
    assert.ok(['accepted', 'cancelled'].includes(offer.status), payment.id)
    assert.equal(payment.totalAmount, Number(offer.offeredPrice))
    if (payment.status !== 'held') {
      // Settled money always adds up to what was held.
      const paid = Math.round((payment.providerPayoutAmount + payment.platformFeeAmount + payment.clientRefundAmount) * 100)
      assert.equal(paid, Math.round(payment.totalAmount * 100), payment.id)
    }
  }
  // Offers that were never accepted never had money on hold.
  for (const offer of mockMyOffers.filter(o => ['pending', 'rejected', 'withdrawn'].includes(o.status))) {
    assert.ok(!payments.some(p => p.offerId === offer.id), offer.id)
  }
})

test('every store-backed scenario passes the real validation for offers, jobs and earnings', async () => {
  for (const [key, scenario] of Object.entries(myOffersDemoScenarios)) {
    if (!('offers' in scenario)) continue
    const store = createMockProviderStore(scenario.offers, mockSplitOffers, scenario.options)
    const offers = await fetchMyOffers(store.fetchOffers, all, signal)
    assert.equal(offers.total, scenario.offers.length, key)
    const jobs = await fetchActiveJobs(store.fetchOffers, signal)
    assert.equal(jobs.truncated, false, key)
    await fetchEarnings(store.fetchEarnings, all, signal)
  }
})

test('the leaky scenario is cleaned: contact survives only on active accepted jobs', async () => {
  const store = createMockProviderStore(myOffersDemoScenarios.leaky.offers)
  const page = await fetchMyOffers(store.fetchOffers, all, signal)
  const withContact = page.items.filter(o => o.clientContact).map(o => o.id)
  assert.deepEqual(withContact, ['my-offer-2', 'my-offer-3', 'my-offer-8'])
  assert.ok(page.items.every(o => !('internalNote' in o)))
})

test('the failure scenarios fail the way the UI expects', async () => {
  await assert.rejects(
    fetchMyOffers(myOffersDemoScenarios.error.source, all, signal),
    e => e instanceof ApiError && e.details.kind === 'network',
  )
  await assert.rejects(
    fetchMyOffers(myOffersDemoScenarios.invalid.source, all, signal),
    e => e instanceof ApiError && e.details.kind === 'invalid-response',
  )
})

test('reset restores offers and payments after any change', async () => {
  const store = createMockProviderStore()
  const before = [await store.fetchOffers(all, signal), await store.fetchEarnings(all, signal)]
  await store.performJobAction('mock-post-2', 'depart')
  store.simulateClientCancel('mock-post-3')
  store.simulateClientComplete('mock-post-8')
  store.settleQueuedReleases()
  store.reset()
  assert.deepEqual([await store.fetchOffers(all, signal), await store.fetchEarnings(all, signal)], before)
})
