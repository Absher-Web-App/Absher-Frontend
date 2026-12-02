// PFE2-09: the provider job lifecycle end to end, against the stateful mock backend.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MutationObserver, QueryClient, QueryObserver } from '@tanstack/react-query'
import { ApiError } from '../../shared/api/apiError.ts'
import { createMockProviderStore } from '../../mocks/provider/myOffers.mock.ts'
import { fetchEarnings } from './earnings/earnings.api.ts'
import { earningsPollInterval, RELEASE_PENDING_POLL_MS } from './earnings/earnings.queries.ts'
import { getEarningInfo } from './earnings/earnings.rules.ts'
import { installContactPrivacy } from './jobs/contact-privacy.ts'
import { jobActionOptions } from './jobs/job-actions.mutations.ts'
import { fetchActiveJobs, findActiveJob } from './jobs/jobs.api.ts'
import { activeJobsOptions } from './jobs/jobs.queries.ts'
import { canPerformJobAction, jobActionRules } from './jobs/jobs.rules.ts'
import { fetchMyOffers } from './offers/my-offers.api.ts'
import { getOfferStatusInfo } from './offers/offer-status.rules.ts'

const PROVIDER = 'provider-1'
const signal = new AbortController().signal
const all = { page: 1, pageSize: 50 }
const NOW = Date.parse('2026-11-30T12:00:00Z')
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

/** Everything the provider can see about one post, read fresh from the mock backend. */
async function snapshot(store, postId) {
  const offers = await fetchMyOffers(store.fetchOffers, all, signal)
  const offer = offers.items.find(o => o.post.id === postId)
  const job = findActiveJob(await fetchActiveJobs(store.fetchOffers, signal), postId)
  const payment = (await fetchEarnings(store.fetchEarnings, all, signal)).items.find(p => p.postId === postId) ?? null
  return {
    view: getOfferStatusInfo(offer, NOW).view,
    postStatus: offer.post.status,
    isActiveJob: job !== null,
    hasContact: offer.clientContact !== null,
    earning: payment && getEarningInfo(payment).view,
    payout: payment && getEarningInfo(payment).payout,
  }
}

function harness(t, options) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  const uninstall = installContactPrivacy(client)
  t.after(() => { uninstall(); client.clear() })
  const store = createMockProviderStore(undefined, undefined, options)
  const requests = []
  const send = async (postId, action) => { requests.push(action); await store.performJobAction(postId, action) }
  const jobs = activeJobsOptions(PROVIDER, store.fetchOffers)
  // A mounted job page: invalidation after an action refetches it.
  t.after(new QueryObserver(client, jobs).subscribe(() => {}))
  const act = async (postId, action, source = send) => {
    const job = findActiveJob(await client.fetchQuery(jobs), postId)
    return new MutationObserver(client, jobActionOptions(client, PROVIDER, source)).mutate({ job, action })
  }
  return { client, store, requests, act, jobs }
}

test('happy path: assigned -> depart -> start -> client completes -> release settles', async t => {
  const { store, act } = harness(t)
  const steps = []
  steps.push(await snapshot(store, 'mock-post-2'))
  await act('mock-post-2', 'depart')
  steps.push(await snapshot(store, 'mock-post-2'))
  await act('mock-post-2', 'start')
  steps.push(await snapshot(store, 'mock-post-2'))
  store.simulateClientComplete('mock-post-2')
  steps.push(await snapshot(store, 'mock-post-2'))
  store.settleQueuedReleases()
  steps.push(await snapshot(store, 'mock-post-2'))

  const active = { view: 'active_job', isActiveJob: true, hasContact: true, earning: 'held', payout: null }
  const done = { view: 'job_completed', postStatus: 'completed', isActiveJob: false, hasContact: false }
  assert.deepEqual(steps, [
    { ...active, postStatus: 'assigned' },
    { ...active, postStatus: 'on_the_way' },
    { ...active, postStatus: 'in_progress' },
    { ...done, earning: 'release_pending', payout: null },
    { ...done, earning: 'released', payout: 162 },
  ])
})

test('the client may complete from every active status, and the provider can do nothing after', async () => {
  for (const postId of ['mock-post-2', 'mock-post-3', 'mock-post-8']) { // assigned, on_the_way, in_progress
    const store = createMockProviderStore()
    assert.equal(store.simulateClientComplete(postId), true)
    const after = await snapshot(store, postId)
    assert.deepEqual([after.view, after.isActiveJob, after.hasContact, after.earning], ['job_completed', false, false, 'release_pending'], postId)
    for (const action of Object.keys(jobActionRules)) {
      await assert.rejects(store.performJobAction(postId, action), e => e.details.status === 409, `${postId} ${action}`)
    }
    assert.equal(store.simulateClientCancel(postId), false)
    assert.equal(store.simulateClientComplete(postId), false)
  }
})

test('every invalid transition is refused by the UI rule and by the backend alike', async () => {
  const statuses = ['assigned', 'on_the_way', 'in_progress']
  const postFor = { assigned: 'mock-post-2', on_the_way: 'mock-post-3', in_progress: 'mock-post-8' }
  for (const action of Object.keys(jobActionRules)) {
    for (const status of statuses) {
      const allowed = canPerformJobAction({ post: { status } }, action)
      assert.equal(allowed, jobActionRules[action].from === status)
      const result = await createMockProviderStore().performJobAction(postFor[status], action).then(() => 'ok', e => e.details.status)
      assert.equal(result, allowed ? 'ok' : 409, `${action} from ${status}`)
    }
  }
})

test('rejected, pending, withdrawn and cancelled offers can never act, see contact or earn', async () => {
  const cases = {
    'mock-post-1': 'awaiting_client', // pending
    'mock-post-4': 'not_selected', // rejected while someone else got the job
    'mock-post-5': 'cancelled_by_client', // accepted, then cancel-and-reopen
    'mock-post-7': 'post_closed', // pending on an expired post
    'mock-post-9': 'withdrawn',
  }
  for (const [postId, view] of Object.entries(cases)) {
    const store = createMockProviderStore()
    const seen = await snapshot(store, postId)
    assert.equal(seen.view, view, postId)
    assert.equal(seen.isActiveJob, false, postId)
    assert.equal(seen.hasContact, false, postId)
    for (const action of Object.keys(jobActionRules)) {
      await assert.rejects(store.performJobAction(postId, action), e => e.details.status === 409, `${postId} ${action}`)
    }
  }
  // Only the cancelled one had money on hold, settled as a 50/50 split.
  assert.equal((await snapshot(createMockProviderStore(), 'mock-post-5')).earning, 'split_50_50')
  assert.equal((await snapshot(createMockProviderStore(), 'mock-post-4')).earning, null)
})

test('cancel-and-reopen at each stage: refund, split, or locked', async () => {
  const store = createMockProviderStore()
  assert.equal(store.simulateClientCancel('mock-post-2'), 'cancelled')
  assert.equal(store.simulateClientCancel('mock-post-3'), 'cancelled')
  assert.equal(store.simulateClientCancel('mock-post-8'), 'locked')
  const [assigned, onTheWay, inProgress] = await Promise.all(['mock-post-2', 'mock-post-3', 'mock-post-8'].map(id => snapshot(store, id)))
  assert.deepEqual([assigned.view, assigned.postStatus, assigned.hasContact, assigned.earning, assigned.payout], ['cancelled_by_client', 'open', false, 'refunded_full', 0])
  assert.deepEqual([onTheWay.earning, onTheWay.payout], ['split_50_50', 45])
  assert.deepEqual([inProgress.view, inProgress.hasContact, inProgress.earning], ['active_job', true, 'held'])
})

test('network failure after the write: one request, honest message, and the refetch shows it was saved', async t => {
  const { store, act, requests } = harness(t, { loseJobActionResponses: true })
  const error = await act('mock-post-2', 'depart').catch(e => e)
  assert.match(error.message, /may not have been saved/)
  assert.equal(error.cause.details.kind, 'network')
  assert.deepEqual(requests, ['depart']) // never retried automatically
  assert.equal((await snapshot(store, 'mock-post-2')).postStatus, 'on_the_way')
})

test('network failure before the write: nothing changes and the job is still actionable', async t => {
  const { act, client, jobs } = harness(t)
  const offline = async () => { throw new ApiError('Could not reach the API gateway.', { kind: 'network' }) }
  const error = await act('mock-post-2', 'depart', offline).catch(e => e)
  assert.match(error.message, /may not have been saved/)
  const job = findActiveJob(client.getQueryData(jobs.queryKey), 'mock-post-2')
  assert.equal(job.post.status, 'assigned')
  assert.equal(canPerformJobAction(job, 'depart'), true)
})

test('a read failure mid-scan fails the whole jobs list instead of showing a partial one', async () => {
  const store = createMockProviderStore()
  const flaky = async (params, s) => {
    if (params.page === 2) throw new ApiError('Could not reach the API gateway.', { kind: 'network' })
    return store.fetchOffers(params, s)
  }
  await assert.rejects(fetchActiveJobs(flaky, signal, { pageSize: 5 }), e => e.details.kind === 'network')
})

test('a failed refetch hides contact until active access can be confirmed again', async t => {
  const { client, jobs } = harness(t)
  await client.fetchQuery(jobs)
  const failing = { ...jobs, staleTime: 0, queryFn: async () => { throw new ApiError('x', { kind: 'network' }) } }
  await assert.rejects(client.fetchQuery(failing))
  assert.equal(findActiveJob(client.getQueryData(jobs.queryKey), 'mock-post-2').clientContact, null)
  assert.equal(client.getQueryState(jobs.queryKey).status, 'error')
  await client.fetchQuery({ ...jobs, staleTime: 0 })
  assert.ok(findActiveJob(client.getQueryData(jobs.queryKey), 'mock-post-2').clientContact)
})

test('async settlement: queued releases settle later on their own, once', async () => {
  // Each mock read takes ~250 ms, so settle well after the first check.
  const store = createMockProviderStore(undefined, undefined, { autoSettleMs: 1_500 })
  const completedAt = Date.now()
  store.simulateClientComplete('mock-post-3')
  assert.equal((await snapshot(store, 'mock-post-3')).earning, 'release_pending')
  assert.ok(Date.now() - completedAt < 1_500, 'the check ran before settlement')
  await sleep(1_500 - (Date.now() - completedAt) + 100)
  const settled = await snapshot(store, 'mock-post-3')
  assert.deepEqual([settled.earning, settled.payout], ['released', 81])
  assert.equal(store.settleQueuedReleases(), 0) // idempotent
  // Other jobs keep their money on hold.
  assert.equal((await snapshot(store, 'mock-post-2')).earning, 'held')
})

test('earnings keep polling while any money is held, including before completion arrives', async () => {
  const store = createMockProviderStore()
  assert.equal(earningsPollInterval(undefined), false)
  assert.equal(earningsPollInterval(await fetchEarnings(store.fetchEarnings, all, signal)), RELEASE_PENDING_POLL_MS)
  store.simulateClientComplete('mock-post-2')
  assert.equal(earningsPollInterval(await fetchEarnings(store.fetchEarnings, all, signal)), RELEASE_PENDING_POLL_MS)
  store.settleQueuedReleases()
  const page = await fetchEarnings(store.fetchEarnings, all, signal)
  assert.equal(earningsPollInterval(page), RELEASE_PENDING_POLL_MS)
  assert.equal(earningsPollInterval({ ...page, items: page.items.filter(item => item.status !== 'held') }), false)
})
