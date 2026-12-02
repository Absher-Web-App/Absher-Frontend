import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MutationObserver, QueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../shared/api/apiError.ts'
import { createMockProviderStore } from '../../../mocks/provider/myOffers.mock.ts'
import { createJobActionSource } from './job-actions.api.ts'
import { describeJobActionError, jobActionOptions, submitJobAction } from './job-actions.mutations.ts'
import { fetchActiveJobs, findActiveJob } from './jobs.api.ts'
import { activeJobsOptions } from './jobs.queries.ts'
import { canPerformJobAction, onTheWayCancellationSplit } from './jobs.rules.ts'
import { myOffersOptions } from '../offers/my-offers.queries.ts'

const PROVIDER = 'provider-1'

function setup(t) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  t.after(() => client.clear())
  const store = createMockProviderStore()
  const requests = []
  const source = async (postId, action) => { requests.push([postId, action]); await store.performJobAction(postId, action) }
  const jobs = activeJobsOptions(PROVIDER, store.fetchOffers)
  const job = async postId => findActiveJob(await client.fetchQuery(jobs), postId)
  const observer = new MutationObserver(client, jobActionOptions(client, PROVIDER, source))
  return { client, store, requests, jobs, job, observer }
}

test('posts to /posts/:id/depart with an encoded ID', async () => {
  const calls = []
  await createJobActionSource(async path => calls.push(path))('post/1?x', 'depart')
  assert.deepEqual(calls, ['/posts/post%2F1%3Fx/depart'])
})

test('depart is offered only from assigned', () => {
  assert.equal(canPerformJobAction({ post: { status: 'assigned' } }, 'depart'), true)
  assert.equal(canPerformJobAction({ post: { status: 'on_the_way' } }, 'depart'), false)
  assert.equal(canPerformJobAction({ post: { status: 'in_progress' } }, 'depart'), false)
})

test('the 50/50 preview uses the backend minor-unit rounding', () => {
  assert.deepEqual(onTheWayCancellationSplit(180), { providerPayout: 90, clientRefund: 90 })
  assert.deepEqual(onTheWayCancellationSplit(99.99), { providerPayout: 50, clientRefund: 49.99 })
  assert.deepEqual(onTheWayCancellationSplit(0.01), { providerPayout: 0.01, clientRefund: 0 })
  assert.deepEqual(onTheWayCancellationSplit(0.1 + 0.2), { providerPayout: 0.15, clientRefund: 0.15 })
})

test('a successful depart refetches offers and jobs before finishing', async t => {
  const { client, store, job, jobs, observer } = setup(t)
  const offers = myOffersOptions(PROVIDER, { page: 1, pageSize: 5 }, store.fetchOffers)
  await client.fetchQuery(offers)
  const before = await job('mock-post-2')
  assert.equal(before.post.status, 'assigned')

  await observer.mutate({ job: before, action: 'depart' })
  assert.equal(client.getQueryState(jobs.queryKey).isInvalidated, true)
  assert.equal(client.getQueryState(offers.queryKey).isInvalidated, true)
  assert.equal((await client.fetchQuery({ ...jobs, staleTime: 0 })).jobs.find(j => j.post.id === 'mock-post-2').post.status, 'on_the_way')
})

test('a job that is not assigned in the cache sends no request', async t => {
  const { job, observer, requests } = setup(t)
  const onTheWay = await job('mock-post-3')
  await assert.rejects(observer.mutate({ job: onTheWay, action: 'depart' }), /not available/)
  assert.deepEqual(requests, [])
})

test('a client cancellation in the meantime gives a clear 409 message and a refetch', async t => {
  const { client, store, job, jobs, observer } = setup(t)
  const stale = await job('mock-post-2')
  store.simulateClientCancel('mock-post-2')

  const error = await observer.mutate({ job: stale, action: 'depart' }).catch(e => e)
  assert.match(error.message, /changed before your update was saved/)
  assert.equal(error.cause.details.status, 409)
  assert.equal(client.getQueryState(jobs.queryKey).isInvalidated, true)
  assert.equal(findActiveJob(await client.fetchQuery({ ...jobs, staleTime: 0 }), 'mock-post-2'), null)
})

test('a second depart on the same job is rejected by the backend', async t => {
  const { store } = setup(t)
  await store.performJobAction('mock-post-2', 'depart')
  await assert.rejects(store.performJobAction('mock-post-2', 'depart'), e => e.details.status === 409)
  await assert.rejects(store.performJobAction('mock-post-4', 'depart'), e => e.details.status === 409) // rejected offer: not this provider's job
  await assert.rejects(store.performJobAction('never-offered', 'depart'), e => e.details.status === 404)
})

test('a fast double click sends exactly one request', async t => {
  const { client, job, observer, requests } = setup(t)
  const assigned = await job('mock-post-2')
  let first
  submitJobAction(client, PROVIDER, request => { first = observer.mutate(request) }, { job: assigned, action: 'depart' })
  submitJobAction(client, PROVIDER, () => assert.fail('second click must be blocked'), { job: assigned, action: 'depart' })
  await first
  assert.equal(requests.length, 1)
})

test('failure messages never suggest a blind retry', () => {
  const http = status => new ApiError('x', { kind: 'http', status, body: undefined, retryAfter: null })
  assert.match(describeJobActionError(new ApiError('x', { kind: 'network' })), /may not have been saved/)
  assert.match(describeJobActionError(http(403)), /Only the provider chosen/)
  assert.match(describeJobActionError(http(404)), /no longer available/)
  assert.match(describeJobActionError(http(500)), /Check its status/)
})

test('the store refuses actions on jobs the provider does not hold', async () => {
  const store = createMockProviderStore()
  const result = await fetchActiveJobs(store.fetchOffers, new AbortController().signal)
  assert.deepEqual(result.jobs.map(j => j.post.id), ['mock-post-2', 'mock-post-3', 'mock-post-8'])
  await assert.rejects(store.performJobAction('mock-post-1', 'depart'), e => e.details.status === 409) // pending offer only
})
