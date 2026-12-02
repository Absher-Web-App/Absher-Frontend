import assert from 'node:assert/strict'
import test from 'node:test'
import { createMockDatabase } from './database.ts'
import { mockCategories } from './categories.ts'
import { mockPaymentHistory } from './payments.mock.ts'
import { mockOfferPostIds } from './scenarios.ts'
import { parseOwnedPost, parseOwnedPostList } from '../features/client/posts/posts.types.ts'
import { postOffersOptions } from '../features/client/offers/offers.queries.ts'
import { paymentHistoryOptions } from '../features/client/payments/payments.queries.ts'
import { jobDetailsOptions, replaceJobDetails } from '../features/client/jobs/jobs.queries.ts'
import { queryKeys } from '../shared/lib/queryKeys.ts'
import { isConflict } from '../shared/api/isConflict.ts'
import { ApiError } from '../shared/api/apiError.ts'
import { QueryClient } from '@tanstack/react-query'

const signal = () => new AbortController().signal
const draft = () => ({ categoryId: mockCategories[0].id, description: 'Wash my car', city: 'Riyadh', area: 'Central',
  exact_address: 'Private address', latitude: 24, longitude: 46, max_price: 200,
  timing_type: 'asap', expires_at: new Date(Date.now() + 86400000).toISOString(), scheduled_at: null })
async function firstPending(db, postId) {
  return (await db.fetchOffers({ postId, page: 1, pageSize: 50 }, signal())).items.find(offer => offer.status === 'pending')
}

test('created posts, offers, lifecycle, profiles and payments share one database through reopening and completion', async () => {
  const db = createMockDatabase('client-a')
  const { id } = db.createPost(draft())
  assert.equal(db.listPosts()[0].offersCount, 0)
  db.addOffers(id)
  assert.equal(db.listPosts()[0].offersCount, 4) // Rejected offers do not count as available bids.
  const first = await firstPending(db, id)
  await db.submit(id, { offerId: first.id, action: 'accept' })
  assert.equal(db.listPosts()[0].status, 'assigned')
  assert.equal(db.getPost(id).providerContact.providerId, first.provider.id)
  const full = parseOwnedPost(db.getPost(id), 'client-a', id)
  assert.equal(full.exactAddress, 'Private address')
  assert.equal('providerContact' in full, false)

  await db.cancelAndReopen(id, { reason: 'Change provider' })
  assert.equal(db.listPosts()[0].status, 'open')
  assert.equal(db.getPost(id).providerContact, undefined)
  assert.equal((await db.fetchPayments(signal()))[0].settlementPending, true)
  db.confirmSettlement(id)
  assert.equal((await db.fetchPayments(signal()))[0].status, 'refunded_full')
  db.addOffers(id)
  const second = await firstPending(db, id)
  assert.notEqual(second.id, first.id)
  await db.submit(id, { offerId: second.id, action: 'accept' })
  assert.equal(db.getPost(id).status, 'assigned')
  db.advanceJob(id, 'on_the_way')
  db.advanceJob(id, 'in_progress')
  await assert.rejects(db.cancelAndReopen(id, { reason: 'Too late' }), { status: 409 })
  const before = await db.fetchProvider(second.provider.id, signal())
  await db.completeAndRate(id, { rating: 5, privateNote: 'Admin-only note' })
  const after = await db.fetchProvider(second.provider.id, signal())
  assert.equal(after.completedJobsCount, before.completedJobsCount + 1)
  assert.equal(db.listPosts()[0].status, 'completed')
  assert.equal(db.getPost(id).providerContact, undefined)
  assert.equal(JSON.stringify(db.getPost(id)).includes('Admin-only note'), false)
  const pending = await db.fetchPayments(signal())
  assert.equal(pending.find(row => row.offerId === second.id).status, 'held')
  db.confirmSettlement(id)
  assert.deepEqual((await db.fetchPayments(signal())).map(row => row.status), ['released', 'refunded_full'])
})

test('permanent cancellation rejects pending offers without creating a payment', async () => {
  const db = createMockDatabase('client-a')
  const { id } = db.createPost(draft())
  db.addOffers(id)
  db.cancelPost(id)
  assert.equal(db.getPost(id).status, 'cancelled')
  assert.equal((await db.fetchOffers({ postId: id, page: 1, pageSize: 50 }, signal())).items.every(offer => offer.status === 'rejected'), true)
  assert.deepEqual(await db.fetchPayments(signal()), [])
  await assert.rejects(db.submit(id, { offerId: id + '-offer-1', action: 'accept' }), { status: 409 })
})

test('a disposed session rejects delayed writes and cannot affect the next account', async () => {
  const old = createMockDatabase('client-a')
  const { id } = old.createPost(draft())
  old.addOffers(id)
  const offer = await firstPending(old, id)
  const pending = old.submit(id, { offerId: offer.id, action: 'accept' })
  old.dispose()
  const next = createMockDatabase('client-b')
  await assert.rejects(pending, { name: 'AbortError' })
  assert.deepEqual(next.listPosts(), [])
  assert.deepEqual(await next.fetchPayments(signal()), [])
  assert.throws(() => next.getPost(id), { status: 404 })
})

test('scenario posts satisfy owned-post validation and unknown IDs are rejected consistently', async () => {
  const db = createMockDatabase('client-a')
  db.loadScenarios()
  assert.equal(parseOwnedPostList(db.listPosts(), 'client-a').length, Object.keys(mockOfferPostIds).length)
  for (const post of db.listPosts()) assert.equal(parseOwnedPost(post, 'client-a', post.id).id, post.id)
  await assert.rejects(db.fetchPost('missing', signal()), { status: 404 })
  await assert.rejects(db.fetchOffers({ postId: 'missing', page: 1, pageSize: 5 }, signal()), { status: 404 })
  assert.throws(() => parseOwnedPostList(db.listPosts(), 'client-b'), error => error.details.status === 404)
})

test('historical payment seeds reference real posts and matching offers', async () => {
  const db = createMockDatabase('client-a', mockPaymentHistory)
  for (const row of await db.fetchPayments(signal())) {
    assert.equal(db.getPost(row.postId).clientId, 'client-a')
    const offers = await db.fetchOffers({ postId: row.postId, page: 1, pageSize: 50 }, signal())
    assert.equal(offers.items.find(offer => offer.id === row.offerId).offeredPrice, row.amount)
  }
})

test('account-scoped queries cannot share offer or payment cache entries', () => {
  const source = async () => []
  const params = { postId: 'post-1', page: 1, pageSize: 5 }
  assert.notDeepEqual(postOffersOptions('a', params, source).queryKey, postOffersOptions('b', params, source).queryKey)
  assert.notDeepEqual(paymentHistoryOptions('a', source).queryKey, paymentHistoryOptions('b', source).queryKey)
})

test('lifecycle replacement preserves the owned-detail cache and removes contact', async () => {
  const db = createMockDatabase('client-a')
  const { id } = db.createPost(draft())
  db.addOffers(id)
  const offer = await firstPending(db, id)
  await db.submit(id, { offerId: offer.id, action: 'accept' })
  const cache = new QueryClient()
  try {
    const fullKey = queryKeys.clientPost('client-a', id)
    const jobKey = queryKeys.clientJob('client-a', id)
    cache.setQueryData(fullKey, parseOwnedPost(db.getPost(id), 'client-a', id))
    await cache.fetchQuery(jobDetailsOptions(jobKey, id, db.fetchPost))
    await replaceJobDetails(cache, jobKey, { ...db.getPost(id), status: 'completed' })
    assert.equal(cache.getQueryData(jobKey).providerContact, undefined)
    assert.equal(cache.getQueryData(fullKey).exactAddress, 'Private address')
    assert.equal(cache.getQueryData(fullKey).category.id, draft().categoryId)
  } finally { cache.clear() }
})

test('conflict detection supports the shared gateway error and source-style errors', () => {
  assert.equal(isConflict(new ApiError('Conflict', { kind: 'http', status: 409, body: undefined, retryAfter: null })), true)
  assert.equal(isConflict({ status: 409 }), true)
  assert.equal(isConflict(new ApiError('Network', { kind: 'network' })), false)
})
