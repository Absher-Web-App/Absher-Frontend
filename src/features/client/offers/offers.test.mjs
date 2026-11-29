import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MutationObserver, QueryClient, QueryObserver } from '@tanstack/react-query'
import { createMockOfferScenario, mockOfferPostIds } from '../../../mocks/offers.mock.ts'
import { createOfferActionSource } from './offers.api.ts'
import { offerActionOptions, submitOfferAction } from './offers.mutations.ts'
import { postOffersKey, postOffersOptions } from './offers.queries.ts'

function createQueryClient(t) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  t.after(() => client.clear())
  return client
}

test('caches pages separately and shares a key prefix for invalidation by post', async (t) => {
  const client = createQueryClient(t)
  const postId = mockOfferPostIds.withOffers
  const first = postOffersOptions('client-1', { postId, page: 1, pageSize: 2 }, createMockOfferScenario().fetchOffers)
  const last = postOffersOptions('client-1', { postId, page: 3, pageSize: 2 }, createMockOfferScenario().fetchOffers)
  const wide = postOffersOptions('client-1', { postId, page: 1, pageSize: 5 }, createMockOfferScenario().fetchOffers)
  const empty = postOffersOptions('client-1', { postId: mockOfferPostIds.empty, page: 1, pageSize: 2 }, createMockOfferScenario().fetchOffers)

  const [firstPage, lastPage, widePage, emptyPage] = await Promise.all(
    [first, last, wide, empty].map((options) => client.fetchQuery(options)),
  )

  assert.deepEqual(firstPage.items.map(({ id }) => id), ['offer-1', 'offer-2'])
  assert.deepEqual(lastPage.items.map(({ id }) => id), ['offer-5'])
  assert.equal(lastPage.total, 5)
  assert.equal(widePage.items.length, 5)
  assert.deepEqual(emptyPage, { items: [], page: 1, pageSize: 2, total: 0 })
  assert.equal(client.getQueryData(first.queryKey), firstPage)

  await client.invalidateQueries({ queryKey: postOffersKey('client-1', postId) })
  assert.equal(client.getQueryState(first.queryKey).isInvalidated, true)
  assert.equal(client.getQueryState(last.queryKey).isInvalidated, true)
  assert.equal(client.getQueryState(empty.queryKey).isInvalidated, false)
})

test('reports a failed mock request and rejects invalid pagination', async (t) => {
  const client = createQueryClient(t)
  const params = { postId: mockOfferPostIds.error, page: 1, pageSize: 2 }
  const failing = postOffersOptions('client-1', params, createMockOfferScenario().fetchOffers)
  await assert.rejects(client.fetchQuery(failing), /Could not load offers/)
  assert.equal(client.getQueryState(failing.queryKey).status, 'error')

  const source = () => assert.fail('Invalid pagination must not reach the source')
  for (const invalid of [{ page: 0 }, { pageSize: 51 }]) {
    await assert.rejects(client.fetchQuery(postOffersOptions('client-1', { ...params, ...invalid }, source)), RangeError)
  }
})

test('sorts all offers before paginating and caches each sort separately', async (t) => {
  const client = createQueryClient(t)
  const postId = mockOfferPostIds.withOffers
  const cases = {
    offered_price: ['offer-4', 'offer-2', 'offer-1', 'offer-5', 'offer-3'],
    avg_rating: ['offer-3', 'offer-1', 'offer-5', 'offer-2', 'offer-4'],
    completed_jobs_count: ['offer-3', 'offer-5', 'offer-1', 'offer-2', 'offer-4'],
  }

  await Promise.all(Object.entries(cases).map(async ([sort, expectedIds]) => {
    const pages = await Promise.all([1, 2, 3].map((page) =>
      client.fetchQuery(postOffersOptions('client-1', { postId, page, pageSize: 2, sort }, createMockOfferScenario().fetchOffers)),
    ))

    assert.deepEqual(pages.flatMap(({ items }) => items.map(({ id }) => id)), expectedIds)
    assert.ok(pages.every(({ total }) => total === expectedIds.length))
  }))

  const cachedQueries = client.getQueryCache().findAll({ queryKey: postOffersKey('client-1', postId) })
  assert.equal(cachedQueries.length, 9)
  await client.invalidateQueries({ queryKey: postOffersKey('client-1', postId) })
  assert.ok(cachedQueries.every(({ state }) => state.isInvalidated))
})

test('rejects unsupported sort keys before calling the source', async (t) => {
  const client = createQueryClient(t)
  const params = { postId: mockOfferPostIds.withOffers, page: 1, pageSize: 2, sort: 'created_at' }
  const source = () => assert.fail('An unsupported sort must not reach the source')
  await assert.rejects(client.fetchQuery(postOffersOptions('client-1', params, source)), /Unsupported offer sort key/)
})

test('cancels a pending mock query', async (t) => {
  const client = createQueryClient(t)
  const postId = mockOfferPostIds.withOffers
  let signal
  const options = postOffersOptions('client-1', { postId, page: 1, pageSize: 2 }, (params, requestSignal) => {
    signal = requestSignal
    return createMockOfferScenario().fetchOffers(params, requestSignal)
  })
  const query = client.fetchQuery(options)
  const rejected = assert.rejects(query, { message: 'CancelledError' })
  await client.cancelQueries({ queryKey: postOffersKey('client-1', postId) })
  await rejected
  assert.equal(signal.aborted, true)
  assert.equal(client.getQueryData(options.queryKey), undefined)
})

test('only public offer and provider fields enter the query cache', async (t) => {
  const client = createQueryClient(t)
  const provider = { id: 'provider-1', displayName: 'Omar', avgRating: 4.8, completedJobsCount: 24 }
  const offer = { id: 'offer-1', offeredPrice: 150, status: 'accepted', provider }
  const page = { items: [offer], page: 1, pageSize: 2, total: 1 }
  const source = async () => ({
    ...page,
    phone: 'mock-phone',
    items: [{
      ...offer,
      privateNote: 'mock-private-note',
      provider: { ...provider, phone: 'mock-phone', adminNotes: 'mock-admin-notes' },
    }],
  })
  const options = postOffersOptions('client-1', { postId: 'post-1', page: 1, pageSize: 2 }, source)

  assert.deepEqual(await client.fetchQuery(options), page)
  assert.deepEqual(client.getQueryData(options.queryKey), page)
})

test('uses just the public gateway accept and decline routes', async () => {
  const paths = []
  const source = createOfferActionSource(async (path) => paths.push(path))
  await source('post/id', { offerId: 'offer?id', action: 'accept' })
  await source('post/id', { offerId: 'offer?id', action: 'decline' })
  assert.deepEqual(paths, [
    '/posts/post%2Fid/offers/offer%3Fid/accept',
    '/posts/post%2Fid/offers/offer%3Fid/decline',
  ])
})

test('blocks a second decision and refreshes active queries after confirmed acceptance', async (t) => {
  const client = createQueryClient(t)
  const scenario = createMockOfferScenario()
  const postId = mockOfferPostIds.withOffers
  const postKey = ['client', 'client-1', 'post', postId]
  const postListKey = ['client', 'client-1', 'posts']
  const paymentKey = ['client', 'client-1', 'payments']
  const offers = postOffersOptions('client-1', { postId, page: 1, pageSize: 2 }, scenario.fetchOffers)
  const sorted = postOffersOptions('client-1', { postId, page: 2, pageSize: 2, sort: 'avg_rating' }, scenario.fetchOffers)
  const post = { queryKey: postKey, queryFn: ({ signal }) => scenario.fetchPost(postId, signal) }
  const payments = { queryKey: paymentKey, queryFn: ({ signal }) => scenario.fetchPayments(signal) }
  await Promise.all([offers, sorted, post, payments].map((options) => client.fetchQuery(options)))
  client.setQueryData(postListKey, [])
  for (const options of [offers, post, payments]) {
    t.after(new QueryObserver(client, options).subscribe(() => {}))
  }

  let requests = 0
  const source = async (...args) => {
    requests++
    await scenario.submit(...args)
  }
  const options = offerActionOptions(client, 'client-1', postId, source, [postKey, postListKey, paymentKey])
  const observer = new MutationObserver(client, options)
  let submitted
  submitOfferAction(client, 'client-1', postId, (decision) => { submitted = observer.mutate(decision) }, {
    offerId: 'offer-1', action: 'accept',
  })
  submitOfferAction(client, 'client-1', postId, () => assert.fail('A second decision must be blocked'), {
    offerId: 'offer-2', action: 'decline',
  })

  assert.equal(client.getQueryData(postKey).status, 'open')
  assert.deepEqual(client.getQueryData(paymentKey), [])
  await submitted
  assert.equal(requests, 1)
  assert.equal(client.getQueryData(postKey).status, 'assigned')
  const [{ heldAt, ...payment }] = client.getQueryData(paymentKey)
  assert.deepEqual(payment, { postId, offerId: 'offer-1', amount: 150, status: 'held' })
  assert.ok(Number.isFinite(Date.parse(heldAt)))
  assert.deepEqual(client.getQueryData(offers.queryKey).items.map(({ status }) => status),
    ['accepted', 'rejected'])
  assert.equal(client.getQueryState(sorted.queryKey).isInvalidated, true)
  assert.equal(client.getQueryState(postListKey).isInvalidated, true)
})

test('declines a single offer and refreshes after a stale decision fails', async (t) => {
  const client = createQueryClient(t)
  const scenario = createMockOfferScenario()
  const postId = mockOfferPostIds.withOffers
  const signal = new AbortController().signal
  const params = { postId, page: 1, pageSize: 5 }
  await scenario.submit(postId, { offerId: 'offer-1', action: 'decline' })
  const [page, post, payments] = await Promise.all([
    scenario.fetchOffers(params, signal),
    scenario.fetchPost(postId, signal),
    scenario.fetchPayments(signal),
  ])
  assert.equal(page.items[0].status, 'rejected')
  assert.equal(page.items[1].status, 'pending')
  assert.equal(post.status, 'open')
  assert.deepEqual(payments, [])

  const offers = postOffersOptions('client-1', params, scenario.fetchOffers)
  await client.fetchQuery(offers)
  const observer = new MutationObserver(client, offerActionOptions(client, 'client-1', postId, scenario.submit, []))
  await assert.rejects(observer.mutate({ offerId: 'offer-1', action: 'accept' }), /no longer available/)
  assert.equal(client.getQueryState(offers.queryKey).isInvalidated, true)
  await assert.rejects(
    scenario.submit(mockOfferPostIds.expired, { offerId: 'offer-2', action: 'accept' }),
    /no longer available/,
  )
})
