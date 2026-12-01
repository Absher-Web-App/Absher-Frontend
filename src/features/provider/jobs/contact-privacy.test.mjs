import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MutationObserver, QueryClient, QueryObserver } from '@tanstack/react-query'
import { createMockProviderStore } from '../../../mocks/provider/myOffers.mock.ts'
import { telHref } from './contact-links.ts'
import { installContactPrivacy } from './contact-privacy.ts'
import { jobActionOptions, submitJobAction } from './job-actions.mutations.ts'
import { findActiveJob } from './jobs.api.ts'
import { activeJobsOptions } from './jobs.queries.ts'
import { myOffersOptions } from '../offers/my-offers.queries.ts'

const PROVIDER = 'provider-1'

function setup(t) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  const uninstall = installContactPrivacy(client)
  t.after(() => { uninstall(); client.clear() })
  const store = createMockProviderStore()
  const jobs = activeJobsOptions(PROVIDER, store.fetchOffers)
  const page = n => myOffersOptions(PROVIDER, { page: n, pageSize: 5 }, store.fetchOffers)
  return { client, store, jobs, page }
}

/** Offer IDs with contact in any cached provider query. */
function cachedContacts(client) {
  const ids = new Set()
  for (const query of client.getQueryCache().findAll({ queryKey: ['provider'] })) {
    for (const o of query.state.data?.items ?? []) if (o.clientContact) ids.add(o.id)
    for (const j of query.state.data?.jobs ?? []) if (j.clientContact) ids.add(j.offerId)
  }
  return [...ids].sort()
}

test('tel: links keep only + and digits, and refuse non-numbers', () => {
  assert.equal(telHref('0500000000'), 'tel:0500000000')
  assert.equal(telHref(' +966 (50) 000-0000 '), 'tel:+966500000000')
  assert.equal(telHref('javascript:alert(1)'), null)
  assert.equal(telHref('call me'), null)
  assert.equal(telHref('12'), null)
  assert.equal(telHref('1234567890123456'), null)
})

test('only accepted active jobs hold contact in the cache', async t => {
  const { client, jobs, page } = setup(t)
  await client.fetchQuery(page(1))
  await client.fetchQuery(page(2))
  await client.fetchQuery(jobs)
  assert.deepEqual(cachedContacts(client), ['my-offer-2', 'my-offer-3', 'my-offer-8'])
})

test('a cancellation seen by a refetch clears contact from every cached page, even inactive ones', async t => {
  const { client, store, jobs, page } = setup(t)
  await client.fetchQuery(page(1)) // holds my-offer-2 and my-offer-3 contact; never refetched below
  store.simulateClientCancel('mock-post-2')
  await client.fetchQuery({ ...jobs, staleTime: 0 })
  assert.deepEqual(cachedContacts(client), ['my-offer-3', 'my-offer-8'])
})

test('a completion seen on a fresh offers page clears that offer from the jobs cache', async t => {
  const { client, store, jobs, page } = setup(t)
  await client.fetchQuery(jobs)
  store.simulateClientComplete('mock-post-8')
  await client.fetchQuery({ ...page(2), staleTime: 0 })
  assert.equal(findActiveJob(client.getQueryData(jobs.queryKey), 'mock-post-8').clientContact, null)
  assert.deepEqual(cachedContacts(client), ['my-offer-2', 'my-offer-3'])
})

test('a 409 after a client cancel leaves no contact behind', async t => {
  const { client, store, jobs, page } = setup(t)
  await client.fetchQuery(page(1))
  const stale = findActiveJob(await client.fetchQuery(jobs), 'mock-post-2')
  // The job page observes the jobs query, so the post-action invalidation refetches it.
  const page_ = new QueryObserver(client, jobs)
  t.after(page_.subscribe(() => {}))
  store.simulateClientCancel('mock-post-2')
  const observer = new MutationObserver(client, jobActionOptions(client, PROVIDER, store.performJobAction))
  await observer.mutate({ job: stale, action: 'depart' }).catch(() => {})
  assert.ok(!cachedContacts(client).includes('my-offer-2'))
})

test('a truncated jobs list never clears contact it could not check', async t => {
  const { client, jobs, page } = setup(t)
  await client.fetchQuery(page(1))
  await client.fetchQuery({ ...jobs, queryFn: async () => ({ jobs: [], scannedOffers: 0, totalOffers: 9, truncated: true }) })
  assert.deepEqual(cachedContacts(client), ['my-offer-2', 'my-offer-3'])
})

test('another account cache is never touched', async t => {
  const { client, store, jobs } = setup(t)
  await client.fetchQuery(myOffersOptions('provider-2', { page: 1, pageSize: 5 }, store.fetchOffers))
  await client.fetchQuery({ ...jobs, queryFn: async () => ({ jobs: [], scannedOffers: 0, totalOffers: 0, truncated: false }) })
  assert.deepEqual(cachedContacts(client), ['my-offer-2', 'my-offer-3'])
})

test('job actions never copy client contact into the mutation cache', async t => {
  const { client, jobs, store } = setup(t)
  const job = findActiveJob(await client.fetchQuery(jobs), 'mock-post-2')
  assert.ok(job.clientContact)
  const observer = new MutationObserver(client, jobActionOptions(client, PROVIDER, store.performJobAction))
  let sent
  submitJobAction(client, PROVIDER, request => { sent = observer.mutate(request) }, { job, action: 'depart' })
  await sent
  const mutations = client.getMutationCache().getAll()
  assert.ok(mutations.length > 0)
  for (const mutation of mutations) assert.equal(mutation.state.variables.job.clientContact, null)
})
