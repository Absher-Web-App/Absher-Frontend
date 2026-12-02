import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MutationObserver, QueryClient, QueryObserver } from '@tanstack/react-query'
import { createMockOfferScenario, mockOfferPostIds } from '../../../mocks/offers.mock.ts'
import { createCancelAndReopenSource } from './jobs.cancel.api.ts'
import { cancelAndReopenOptions } from './jobs.cancel.mutations.ts'
import { getCancellationPolicy, isExpiredAsap, validateCancellation } from './jobs.cancel.rules.ts'
import { getAssignedProviderPhone } from './jobs.contact.ts'
import { jobDetailsOptions, replaceJobDetails } from './jobs.queries.ts'
import { getClientJobActions, getJobStatusLabel } from './jobs.rules.ts'

test('labels an open post using its expiry and total offer count', () => {
  const post = { id: 'post-1', status: 'open', isExpired: false, offersCount: 0 }
  assert.equal(getJobStatusLabel(post), 'Waiting for Providers')
  assert.equal(getJobStatusLabel({ ...post, offersCount: 5 }), 'Offers Received')
  assert.equal(getJobStatusLabel({ ...post, isExpired: true, offersCount: 5 }), 'Expired')
  assert.deepEqual(getClientJobActions(post), ['manageOffers', 'cancelPost'])
  assert.deepEqual(getClientJobActions({ ...post, isExpired: true }), ['cancelPost'])
})

test('allows only the documented client actions at each active and final status', () => {
  const cases = [
    ['assigned', 'Provider Assigned', ['cancelAndReopen', 'completeAndRate']],
    ['on_the_way', 'Provider On the Way', ['cancelAndReopen', 'completeAndRate']],
    ['in_progress', 'Work in Progress', ['completeAndRate']],
    ['completed', 'Completed', []],
    ['cancelled', 'Cancelled', []],
  ]

  for (const [status, label, actions] of cases) {
    // An elapsed original expiry doesn't change the status of an assigned job.
    const post = { id: 'post-1', status, isExpired: true, offersCount: 5 }
    assert.equal(getJobStatusLabel(post), label)
    assert.deepEqual(getClientJobActions(post), actions)
  }
})

test('the mock exposes recorded milestones as the job progresses', async () => {
  const scenario = createMockOfferScenario()
  const signal = new AbortController().signal
  const postId = mockOfferPostIds.withOffers
  await scenario.submit(postId, { offerId: 'offer-1', action: 'accept' })

  const [assigned, onTheWay, inProgress, completed, cancelled] = await Promise.all(
    [postId, mockOfferPostIds.onTheWay, mockOfferPostIds.inProgress,
      mockOfferPostIds.completed, mockOfferPostIds.cancelled]
      .map((id) => scenario.fetchPost(id, signal)),
  )
  assert.equal(assigned.status, 'assigned')
  assert.ok(assigned.assignedAt)
  assert.equal(assigned.departedAt, null)
  assert.ok(onTheWay.departedAt)
  assert.equal(onTheWay.startedAt, undefined)
  assert.ok(inProgress.startedAt)
  assert.equal(inProgress.completedAt, undefined)
  assert.ok(completed.completedAt)
  assert.equal(cancelled.assignedAt, undefined)
})

const contactPost = {
  id: 'post-with-contact',
  status: 'assigned',
  isExpired: false,
  offersCount: 1,
  assignedProviderId: 'provider-1',
  providerContact: { providerId: 'provider-1', phone: '+1 202-555-0101' },
}

test('requires an active job and a phone for the assigned provider', () => {
  for (const status of ['assigned', 'on_the_way', 'in_progress']) {
    assert.equal(getAssignedProviderPhone({ ...contactPost, status }), '+1 202-555-0101')
  }
  for (const status of ['open', 'completed', 'cancelled']) {
    assert.equal(getAssignedProviderPhone({ ...contactPost, status }), null)
  }
  assert.equal(getAssignedProviderPhone({ ...contactPost, assignedProviderId: 'provider-2' }), null)
  assert.equal(getAssignedProviderPhone({ ...contactPost, assignedProviderId: null }), null)
  assert.equal(getAssignedProviderPhone({ ...contactPost, providerContact: undefined }), null)
  assert.equal(getAssignedProviderPhone({
    ...contactPost,
    providerContact: { providerId: 'provider-1', phone: ' ' },
  }), null)
})

test('completion and reopening remove the old contact from the same cached post', async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  t.after(() => client.clear())
  const key = ['client', 'post', contactPost.id]
  const options = jobDetailsOptions(key, contactPost.id, async () => ({
    ...contactPost,
    providerContact: { ...contactPost.providerContact, email: 'private-email' },
  }))

  for (const status of ['completed', 'open']) {
    await client.fetchQuery(options)
    assert.deepEqual(client.getQueryData(key).providerContact, contactPost.providerContact)
    // The status still wins if a source mistakenly returns the old contact.
    await replaceJobDetails(client, key, { ...contactPost, status })
    assert.equal(client.getQueryData(key).status, status)
    assert.equal('providerContact' in client.getQueryData(key), false)
  }

  await client.fetchQuery(jobDetailsOptions(key, contactPost.id, async () => ({
    ...contactPost, status: 'completed',
  })))
  assert.equal('providerContact' in client.getQueryData(key), false)
})

test('sign-out clears cached contact and cancels an in-flight job request', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const key = ['client', 'post', contactPost.id]
  await client.fetchQuery(jobDetailsOptions(key, contactPost.id, async () => contactPost))
  assert.ok(client.getQueryData(key).providerContact)

  let requestSignal
  let finishRequest
  const pending = client.fetchQuery(jobDetailsOptions(key, contactPost.id, (_, signal) => {
    requestSignal = signal
    return new Promise((resolve) => { finishRequest = resolve })
  }))
  const cancelled = assert.rejects(pending)
  client.clear()
  finishRequest(contactPost)
  await cancelled
  assert.equal(requestSignal.aborted, true)
  assert.equal(client.getQueryData(key), undefined)
})

test('validates the reason and only includes a future expiry for expired ASAP posts', () => {
  const now = Date.parse('2026-11-28T12:00:00Z')
  const expired = { ...contactPost, timingType: 'asap', expiresAt: new Date(now).toISOString() }
  const future = '2026-11-29T12:00:00.000Z'

  assert.equal(getCancellationPolicy(expired), 'fullRefund')
  assert.equal(getCancellationPolicy({ ...expired, status: 'on_the_way' }), 'splitHalf')
  assert.equal(isExpiredAsap(expired, now), true)
  assert.throws(() => validateCancellation(expired, { reason: '   ' }, now), /Enter a reason/)
  assert.throws(() => validateCancellation({ ...expired, status: 'in_progress' }, { reason: 'Try' }, now),
    /Cancellation is unavailable/)
  assert.throws(() => validateCancellation(expired, { reason: 'Try', newExpiresAt: expired.expiresAt }, now),
    /future/)
  assert.throws(() => validateCancellation(expired, { reason: 'Try', newExpiresAt: 'invalid' }, now), /future/)
  assert.deepEqual(validateCancellation(expired, { reason: ' Changed plans ' }, now), { reason: 'Changed plans' })
  assert.deepEqual(validateCancellation(expired, { reason: 'Try', newExpiresAt: future }, now),
    { reason: 'Try', newExpiresAt: future })
  assert.deepEqual(validateCancellation(contactPost, { reason: 'Try', newExpiresAt: future }, now), { reason: 'Try' })
})

test('uses the documented gateway route and cancellation payload', async () => {
  const input = { reason: 'Changed plans', newExpiresAt: '2026-11-29T12:00:00.000Z' }
  const source = createCancelAndReopenSource(async (path, body) => {
    assert.equal(path, '/posts/post%2Fone/cancel-and-reopen')
    assert.deepEqual(body, input)
    return { ...contactPost, status: 'open' }
  })
  assert.equal((await source('post/one', input)).status, 'open')
})

test('the mock closes an expired ASAP post without a new expiry and reopens with a future expiry', async () => {
  const postId = mockOfferPostIds.assignedExpired
  const newExpiresAt = new Date(Date.now() + 86_400_000).toISOString()
  const scenario = createMockOfferScenario()
  const closed = await scenario.cancelAndReopen(postId, { reason: 'Changed plans' })
  const reopened = await createMockOfferScenario().cancelAndReopen(postId, { reason: 'Changed plans', newExpiresAt })
  assert.equal(closed.status, 'cancelled')
  assert.equal(reopened.status, 'open')
  assert.equal(reopened.expiresAt, newExpiresAt)
  assert.equal(reopened.isExpired, false)
  assert.equal(reopened.providerContact, undefined)
  scenario.confirmSettlement(postId)
  const payments = await scenario.fetchPayments(new AbortController().signal)
  assert.equal(payments[0].status, 'refunded_full')
})

test('confirmed cancellation drops contact and refreshes offers and pending settlement', async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  t.after(() => client.clear())
  const scenario = createMockOfferScenario()
  const postId = mockOfferPostIds.onTheWay
  const details = jobDetailsOptions(['client', 'post', postId], postId, scenario.fetchPost)
  const paymentKey = ['client', 'payments']
  const payments = { queryKey: paymentKey, queryFn: ({ signal }) => scenario.fetchPayments(signal) }
  const offersKey = ['client', 'offers', postId, { page: 1 }]
  await client.fetchQuery(details)
  client.setQueryData(offersKey, [])
  for (const options of [details, payments]) {
    t.after(new QueryObserver(client, options).subscribe(() => {}))
  }
  const mutation = new MutationObserver(client, cancelAndReopenOptions(
    client, details, scenario.cancelAndReopen, [offersKey, paymentKey],
  ))

  await mutation.mutate({ postId, policy: 'splitHalf', expiredAsap: false, acceptedAmount: client.getQueryData(details.queryKey).acceptedAmount, input: { reason: 'Changed plans' } })
  assert.equal(client.getQueryData(details.queryKey).status, 'open')
  assert.equal(client.getQueryData(details.queryKey).providerContact, undefined)
  assert.equal(client.getQueryState(offersKey).isInvalidated, true)
  assert.equal(client.getQueryData(paymentKey)[0].settlementPending, true)
  assert.equal(client.getQueryData(paymentKey)[0].status, 'held')

  scenario.confirmSettlement(postId)
  await client.invalidateQueries({ queryKey: paymentKey })
  assert.equal(client.getQueryData(paymentKey)[0].status, 'split_50_50')
  assert.equal(client.getQueryData(paymentKey)[0].settlementPending, undefined)
})

test('reloads job details after a 409 and prevents sending a stale preview', async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  t.after(() => client.clear())
  const scenario = createMockOfferScenario()
  const postId = mockOfferPostIds.cancellationConflict
  const details = jobDetailsOptions(['client', 'post', postId], postId, scenario.fetchPost)
  t.after(new QueryObserver(client, details).subscribe(() => {}))
  await client.fetchQuery(details)

  let attempts = 0
  const source = async (...args) => {
    attempts++
    return scenario.cancelAndReopen(...args)
  }
  const mutation = new MutationObserver(client, cancelAndReopenOptions(client, details, source, []))
  const request = { postId, expiredAsap: false, acceptedAmount: client.getQueryData(details.queryKey).acceptedAmount, input: { reason: 'Changed plans' } }
  await assert.rejects(mutation.mutate({ ...request, policy: 'fullRefund' }), /job changed/)
  assert.equal(attempts, 0)
  await assert.rejects(mutation.mutate({ ...request, policy: 'splitHalf' }), /job changed/)
  assert.equal(attempts, 1)
  assert.equal(client.getQueryData(details.queryKey).status, 'in_progress')
})
