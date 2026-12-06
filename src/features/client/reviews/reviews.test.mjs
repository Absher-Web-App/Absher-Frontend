import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MutationObserver, QueryClient, QueryObserver } from '@tanstack/react-query'
import { createMockOfferScenario, mockOfferPostIds } from '../../../mocks/offers.mock.ts'
import { jobDetailsOptions } from '../jobs/jobs.queries.ts'
import { providerProfileKey } from '../providers/providers.queries.ts'
import { createCompleteAndRateSource } from './reviews.api.ts'
import { completeAndRateOptions, createCompletionRequest } from './reviews.mutations.ts'
import { validateReview } from './reviews.schema.ts'
import { ApiError } from '../../../shared/api/apiError.ts'

test('requires a whole-number rating and omits an empty private note', () => {
  for (const rating of [NaN, 0, 1.5, 6, '5']) {
    assert.throws(() => validateReview({ rating }), /اختر تقييمًا بعدد صحيح من 1 إلى 5/)
  }
  for (const rating of [1, 2, 3, 4, 5]) {
    assert.deepEqual(validateReview({ rating, privateNote: '  ' }), { rating })
  }
  assert.deepEqual(validateReview({ rating: 4, privateNote: '  Admin only  ' }), {
    rating: 4, privateNote: 'Admin only',
  })
})

test('forwards the private note only in a one-shot request to the completion endpoint', async () => {
  const source = createCompleteAndRateSource(async (path, body) => {
    assert.equal(path, '/posts/post%2Fone/complete')
    assert.deepEqual(body, { rating: 5, privateNote: 'Admin only' })
    return { id: 'post/one', status: 'completed' }
  })
  const request = createCompletionRequest('post/one', { rating: 5, privateNote: 'Admin only' }, source)
  assert.deepEqual(JSON.parse(JSON.stringify(request)), { postId: 'post/one', rating: 5 })
  assert.equal((await request.send()).status, 'completed')
  await assert.rejects(request.send(), /already been used/)
})

test('the mock rejects completion until work starts and waits for payment confirmation', async () => {
  const scenario = createMockOfferScenario()
  const signal = new AbortController().signal
  const assignedId = mockOfferPostIds.withOffers
  await scenario.submit(assignedId, { offerId: 'offer-1', action: 'accept' })
  const input = { rating: 5, privateNote: 'Admin only' }
  await assert.rejects(scenario.completeAndRate(assignedId, input), { status: 409 })
  scenario.advanceJob(assignedId, 'on_the_way')
  await assert.rejects(scenario.completeAndRate(assignedId, input), { status: 409 })
  scenario.advanceJob(assignedId, 'in_progress')
  const post = await scenario.completeAndRate(assignedId, input)
  assert.equal(post.status, 'completed')
  assert.ok(post.completedAt)
  assert.equal(post.providerContact, undefined)
  assert.equal('privateNote' in post, false)
  await assert.rejects(scenario.completeAndRate(assignedId, { rating: 4, privateNote: 'Repeat' }), { status: 409 })
  const held = (await scenario.fetchPayments(signal)).find(({ postId }) => postId === assignedId)
  assert.equal(held.status, 'held')
  assert.equal(held.settlementPending, true)
  scenario.confirmSettlement(assignedId)
  const payments = await scenario.fetchPayments(signal)
  assert.equal(payments.find(({ postId }) => postId === assignedId).status, 'released')
  assert.equal(JSON.stringify(payments).includes('Admin only'), false)
})

test('a confirmed review refreshes the post, provider profile, and payments without caching the note', async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  t.after(() => client.clear())
  const scenario = createMockOfferScenario()
  const postId = mockOfferPostIds.inProgress
  const details = jobDetailsOptions(['client', 'post', postId], postId, scenario.fetchPost)
  const paymentKey = ['client', 'payments']
  const payments = { queryKey: paymentKey, queryFn: ({ signal }) => scenario.fetchPayments(signal) }
  for (const options of [details, payments]) {
    t.after(new QueryObserver(client, options).subscribe(() => {}))
  }
  const post = await client.fetchQuery(details)
  assert.ok(post.providerContact)
  const profileKey = providerProfileKey(post.assignedProviderId)
  client.setQueryData(profileKey, { id: post.assignedProviderId })

  const privateNote = 'Confidential admin note'
  const source = async (id, input) => {
    assert.equal(input.privateNote, privateNote)
    return { ...await scenario.completeAndRate(id, input), privateNote }
  }
  const observer = new MutationObserver(client, completeAndRateOptions(client, details, [paymentKey]))
  const request = createCompletionRequest(postId, { rating: 5, privateNote }, source)
  assert.equal(await observer.mutate(request), 5)
  assert.equal(client.getQueryData(details.queryKey).status, 'completed')
  assert.equal(client.getQueryData(details.queryKey).providerContact, undefined)
  assert.equal(client.getQueryData(paymentKey)[0].settlementPending, true)
  assert.equal(client.getQueryState(profileKey).isInvalidated, true)
  assert.equal(JSON.stringify(client.getQueryData(details.queryKey)).includes(privateNote), false)
  assert.equal(JSON.stringify(observer.getCurrentResult()).includes(privateNote), false)
})

test('refetches after a completion conflict without retaining the raw gateway error', async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  t.after(() => client.clear())
  const scenario = createMockOfferScenario()
  const postId = mockOfferPostIds.inProgress
  const details = jobDetailsOptions(['client', 'post', postId], postId, scenario.fetchPost)
  t.after(new QueryObserver(client, details).subscribe(() => {}))

  const privateNote = 'Do not cache this'
  const source = async (id, payload) => {
    await scenario.completeAndRate(id, { rating: 4 })
    throw new ApiError('HTTP 409', {
      kind: 'http', status: 409, retryAfter: null,
      body: { error: { message: 'Post can only be completed once work is in progress' }, payload },
    })
  }
  const observer = new MutationObserver(client, completeAndRateOptions(client, details, []))
  const request = createCompletionRequest(postId, { rating: 5, privateNote }, source)
  await assert.rejects(observer.mutate(request), /Post can only be completed once work is in progress/)
  assert.equal(client.getQueryData(details.queryKey).status, 'completed')
  assert.equal(client.getQueryData(details.queryKey).providerContact, undefined)
  assert.equal(JSON.stringify(observer.getCurrentResult()).includes(privateNote), false)
})
