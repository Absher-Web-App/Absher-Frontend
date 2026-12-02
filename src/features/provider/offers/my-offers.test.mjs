import assert from 'node:assert/strict'
import { test } from 'node:test'
import { QueryClient } from '@tanstack/react-query'
import { createMockMyOffersSource, mockMyOffers } from '../../../mocks/provider/myOffers.mock.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import { canSeeClientContact, createMyOffersSource } from './my-offers.api.ts'
import { myOffersKey, myOffersOptions } from './my-offers.queries.ts'

function createQueryClient(t) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  t.after(() => client.clear())
  return client
}

const page = (items, extra = {}) => ({ items, page: 1, pageSize: 10, total: items.length, ...extra })

test('caches each page separately under one per-provider prefix', async (t) => {
  const client = createQueryClient(t)
  const source = createMockMyOffersSource()
  const first = myOffersOptions('provider-1', { page: 1, pageSize: 4 }, source)
  const second = myOffersOptions('provider-1', { page: 2, pageSize: 4 }, source)
  const other = myOffersOptions('provider-2', { page: 1, pageSize: 4 }, source)

  const [p1, p2] = await Promise.all([first, second, other].map(options => client.fetchQuery(options)))
  assert.deepEqual(p1.items.map(({ id }) => id), ['my-offer-1', 'my-offer-2', 'my-offer-3', 'my-offer-4'])
  assert.deepEqual(p2.items.map(({ id }) => id), mockMyOffers.slice(4, 8).map(({ id }) => id))
  assert.equal(p2.total, mockMyOffers.length)

  await client.invalidateQueries({ queryKey: myOffersKey('provider-1') })
  assert.equal(client.getQueryState(first.queryKey).isInvalidated, true)
  assert.equal(client.getQueryState(second.queryKey).isInvalidated, true)
  assert.equal(client.getQueryState(other.queryKey).isInvalidated, false)
})

test('keys sit under the provider root cleared on logout, apart from public profiles', () => {
  const key = myOffersKey('provider-1')
  assert.deepEqual(key.slice(0, 1), queryKeys.providerRoot)
  const profile = queryKeys.providerProfile('provider-1')
  assert.notDeepEqual(key.slice(0, profile.length), profile)
})

test('rejects invalid pagination before calling the source', async (t) => {
  const client = createQueryClient(t)
  const source = () => assert.fail('Invalid pagination must not reach the source')
  for (const params of [{ page: 0, pageSize: 10 }, { page: 1.5, pageSize: 10 }, { page: 1, pageSize: 0 }, { page: 1, pageSize: 51 }]) {
    await assert.rejects(client.fetchQuery(myOffersOptions('provider-1', params, source)), RangeError)
  }
})

test('maps gateway pagination and scopes flat contact fields to accepted active jobs', async () => {
  const paths = []
  const active = mockMyOffers[1]
  const { phone, ...address } = active.clientContact
  const row = { ...active, postId: active.post.id, offeredPrice: 180, post: { ...active.post, ...address, counterpartyPhone: phone } }
  const source = createMyOffersSource(async path => {
    paths.push(path)
    return { data: [row, { ...row, id: 'closed', post: { ...row.post, status: 'completed' } }], page: 2, limit: 10, total: 12 }
  })
  const result = await source({ page: 2, pageSize: 10 }, new AbortController().signal)
  assert.deepEqual(paths, ['/offers/mine?page=2&limit=10'])
  assert.equal(result.pageSize, 10)
  assert.deepEqual(result.items[0].clientContact, active.clientContact)
  assert.equal(result.items[1].clientContact, null)
  assert.doesNotMatch(JSON.stringify(result.items.map(item => item.post)), /counterpartyPhone|exactAddress|latitude|longitude/)
})

test('strips unknown fields and keeps contact only for accepted active jobs', async (t) => {
  const client = createQueryClient(t)
  const [pending, assigned] = mockMyOffers
  const completed = mockMyOffers.find(({ post }) => post.status === 'completed')
  const contact = assigned.clientContact
  const leak = { privateNote: 'x', provider: { phone: 'x' } }
  const source = async () => ({
    ...page([
      { ...pending, ...leak, clientContact: contact },
      { ...assigned, ...leak, clientContact: { ...contact, email: 'x' } },
      { ...completed, clientContact: contact },
    ]),
    secret: 'x',
  })

  const result = await client.fetchQuery(myOffersOptions('provider-1', { page: 1, pageSize: 10 }, source))
  assert.deepEqual(result, page([
    { ...pending, clientContact: null },
    assigned,
    { ...completed, clientContact: null },
  ]))
})

test('contact visibility follows the US-10 rule', () => {
  for (const status of ['assigned', 'on_the_way', 'in_progress']) assert.equal(canSeeClientContact('accepted', status), true)
  for (const status of ['open', 'completed', 'cancelled', 'expired']) assert.equal(canSeeClientContact('accepted', status), false)
  for (const offer of ['pending', 'rejected', 'cancelled', 'withdrawn']) assert.equal(canSeeClientContact(offer, 'assigned'), false)
})

test('reports malformed responses and source failures as query errors', async (t) => {
  const client = createQueryClient(t)
  const params = { page: 1, pageSize: 10 }
  const malformed = [
    { items: 'nope' },
    page([{ ...mockMyOffers[0], offeredPrice: '150.001' }]),
    page([{ ...mockMyOffers[0], status: 'unknown' }]),
  ]
  for (const body of malformed) {
    const options = myOffersOptions('provider-1', params, async () => body)
    await assert.rejects(client.fetchQuery(options), { name: 'ApiError', details: { kind: 'invalid-response' } })
    client.removeQueries({ queryKey: options.queryKey })
  }

  const failing = myOffersOptions('provider-1', params, async () => { throw new Error('Mock request failed') })
  await assert.rejects(client.fetchQuery(failing), /Mock request failed/)
  assert.equal(client.getQueryState(failing.queryKey).status, 'error')
})

test('an empty list is a success, not an error', async (t) => {
  const client = createQueryClient(t)
  const options = myOffersOptions('provider-1', { page: 1, pageSize: 10 }, createMockMyOffersSource([]))
  assert.deepEqual(await client.fetchQuery(options), page([], { total: 0 }))
  assert.equal(client.getQueryState(options.queryKey).status, 'success')
})

test('cancelling the query aborts the request signal', async (t) => {
  const client = createQueryClient(t)
  let signal
  const mock = createMockMyOffersSource()
  const options = myOffersOptions('provider-1', { page: 1, pageSize: 10 }, (params, s) => { signal = s; return mock(params, s) })
  const rejected = assert.rejects(client.fetchQuery(options), { message: 'CancelledError' })
  await client.cancelQueries({ queryKey: myOffersKey('provider-1') })
  await rejected
  assert.equal(signal.aborted, true)
})
