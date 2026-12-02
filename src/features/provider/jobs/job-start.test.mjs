import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MutationObserver, QueryClient } from '@tanstack/react-query'
import { createMockProviderStore } from '../../../mocks/provider/myOffers.mock.ts'
import { createJobActionSource } from './job-actions.api.ts'
import { jobActionOptions, submitJobAction } from './job-actions.mutations.ts'
import { findActiveJob } from './jobs.api.ts'
import { activeJobsOptions } from './jobs.queries.ts'
import { canPerformJobAction } from './jobs.rules.ts'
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
  const fresh = async postId => findActiveJob(await client.fetchQuery({ ...jobs, staleTime: 0 }), postId)
  const observer = new MutationObserver(client, jobActionOptions(client, PROVIDER, source))
  return { client, store, requests, jobs, job, fresh, observer }
}

test('posts to /posts/:id/start', async () => {
  const calls = []
  await createJobActionSource(async path => calls.push(path))('mock-post-3', 'start')
  assert.deepEqual(calls, ['/posts/mock-post-3/start'])
})

test('start is offered only from on_the_way', () => {
  assert.equal(canPerformJobAction({ post: { status: 'assigned' } }, 'start'), false)
  assert.equal(canPerformJobAction({ post: { status: 'on_the_way' } }, 'start'), true)
  assert.equal(canPerformJobAction({ post: { status: 'in_progress' } }, 'start'), false)
})

test('a successful start refetches and shows in_progress everywhere', async t => {
  const { client, store, job, fresh, jobs, observer } = setup(t)
  const offers = myOffersOptions(PROVIDER, { page: 1, pageSize: 5 }, store.fetchOffers)
  await client.fetchQuery(offers)
  await observer.mutate({ job: await job('mock-post-3'), action: 'start' })
  assert.equal(client.getQueryState(jobs.queryKey).isInvalidated, true)
  assert.equal(client.getQueryState(offers.queryKey).isInvalidated, true)
  assert.equal((await fresh('mock-post-3')).post.status, 'in_progress')
})

test('full provider flow: depart then start', async t => {
  const { job, fresh, observer, requests } = setup(t)
  await observer.mutate({ job: await job('mock-post-2'), action: 'depart' })
  await observer.mutate({ job: await fresh('mock-post-2'), action: 'start' })
  assert.equal((await fresh('mock-post-2')).post.status, 'in_progress')
  assert.deepEqual(requests, [['mock-post-2', 'depart'], ['mock-post-2', 'start']])
})

test('start cannot skip depart: an assigned job sends no request', async t => {
  const { job, observer, requests } = setup(t)
  await assert.rejects(observer.mutate({ job: await job('mock-post-2'), action: 'start' }), /not available/)
  assert.deepEqual(requests, [])
})

test('stale state: client cancelled while on the way gives 409 and the job disappears', async t => {
  const { store, job, fresh, observer } = setup(t)
  const stale = await job('mock-post-3')
  assert.equal(store.simulateClientCancel('mock-post-3'), 'cancelled')
  const error = await observer.mutate({ job: stale, action: 'start' }).catch(e => e)
  assert.match(error.message, /changed before your update was saved/)
  assert.equal(error.cause.details.status, 409)
  assert.equal(await fresh('mock-post-3'), null)
})

test('stale state: client completed meanwhile gives 409', async t => {
  const { store, job, fresh, observer } = setup(t)
  const stale = await job('mock-post-3')
  store.simulateClientComplete('mock-post-3')
  const error = await observer.mutate({ job: stale, action: 'start' }).catch(e => e)
  assert.equal(error.cause.details.status, 409)
  assert.equal(await fresh('mock-post-3'), null)
})

test('stale state: starting twice (another tab) gives 409', async t => {
  const { store, job, fresh, observer } = setup(t)
  const stale = await job('mock-post-3')
  await store.performJobAction('mock-post-3', 'start') // the other tab
  const error = await observer.mutate({ job: stale, action: 'start' }).catch(e => e)
  assert.equal(error.cause.details.status, 409)
  assert.equal((await fresh('mock-post-3')).post.status, 'in_progress')
})

test('once in progress the client cancel is locked', async () => {
  const store = createMockProviderStore()
  assert.equal(store.simulateClientCancel('mock-post-8'), 'locked')
  await store.performJobAction('mock-post-3', 'start')
  assert.equal(store.simulateClientCancel('mock-post-3'), 'locked')
  assert.equal(store.simulateClientCancel('mock-post-6'), false) // completed: not active
})

test('a fast double click on start sends exactly one request', async t => {
  const { client, job, observer, requests } = setup(t)
  const onTheWay = await job('mock-post-3')
  let first
  submitJobAction(client, PROVIDER, request => { first = observer.mutate(request) }, { job: onTheWay, action: 'start' })
  submitJobAction(client, PROVIDER, () => assert.fail('second click must be blocked'), { job: onTheWay, action: 'start' })
  await first
  assert.equal(requests.length, 1)
})
