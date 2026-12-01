import assert from 'node:assert/strict'
import { test } from 'node:test'
import { QueryClient } from '@tanstack/react-query'
import { createMockMyOffersSource, mockLargeAccountOffers, mockMyOffers } from '../../../mocks/provider/myOffers.mock.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import { fetchActiveJobs, findActiveJob, toActiveJob } from './jobs.api.ts'
import { activeJobsKey, activeJobsOptions } from './jobs.queries.ts'
import { isActiveJobStatus, jobStageInfo } from './jobs.rules.ts'

const signal = () => new AbortController().signal

function countingSource(offers) {
  const mock = createMockMyOffersSource(offers)
  const pages = []
  const source = (params, s) => { pages.push(params.page); return mock(params, s) }
  return { source, pages }
}

test('only accepted offers on assigned / on_the_way / in_progress posts become jobs', async () => {
  const result = await fetchActiveJobs(createMockMyOffersSource(), signal())
  assert.deepEqual(result.jobs.map(job => job.offerId), ['my-offer-2', 'my-offer-3', 'my-offer-8'])
  assert.deepEqual(result.jobs.map(job => job.post.status), ['assigned', 'on_the_way', 'in_progress'])
  assert.equal(result.scannedOffers, mockMyOffers.length)
  assert.equal(result.truncated, false)
  for (const status of ['open', 'completed', 'cancelled', 'expired']) {
    assert.equal(toActiveJob({ ...mockMyOffers[1], post: { ...mockMyOffers[1].post, status } }), null)
  }
  assert.equal(toActiveJob({ ...mockMyOffers[1], status: 'cancelled' }), null)
})

test('reads every page so active jobs on later pages are found', async () => {
  const { source, pages } = countingSource(mockLargeAccountOffers)
  const result = await fetchActiveJobs(source, signal())
  assert.deepEqual(pages, [1, 2, 3])
  assert.deepEqual(result.jobs.map(job => job.offerId), ['bulk-offer-60', 'bulk-offer-110'])
  assert.deepEqual([result.scannedOffers, result.totalOffers, result.truncated], [120, 120, false])
})

test('stops at the page cap and reports the result as truncated', async () => {
  const { source, pages } = countingSource(mockLargeAccountOffers)
  const result = await fetchActiveJobs(source, signal(), { pageSize: 50, maxPages: 2 })
  assert.deepEqual(pages, [1, 2])
  assert.deepEqual(result.jobs.map(job => job.offerId), ['bulk-offer-60'])
  assert.deepEqual([result.scannedOffers, result.totalOffers, result.truncated], [100, 120, true])
})

test('an exact page boundary does not request an extra empty page', async () => {
  const { source, pages } = countingSource(mockMyOffers.slice(0, 4))
  await fetchActiveJobs(source, signal(), { pageSize: 2 })
  assert.deepEqual(pages, [1, 2])
})

test('drops a repeated offer when a new offer shifts items between pages', async () => {
  const [first, active] = mockMyOffers.slice(0, 2)
  const pagesData = { 1: [first, active], 2: [active] } // `active` slid onto page 2
  const source = async ({ page, pageSize }) => ({ items: pagesData[page], page, pageSize, total: 3 })
  const result = await fetchActiveJobs(source, signal(), { pageSize: 2 })
  assert.deepEqual(result.jobs.map(job => job.offerId), ['my-offer-2'])
})

test('keeps server contact on active jobs and never adds it elsewhere', async () => {
  const leaky = createMockMyOffersSource(mockMyOffers.map(offer => ({ ...offer, clientContact: mockMyOffers[1].clientContact })))
  const result = await fetchActiveJobs(leaky, signal())
  assert.ok(result.jobs.every(job => job.clientContact?.phone))
  assert.equal(result.jobs.length, 3)
})

test('one failing page fails the whole query instead of showing a partial list', async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  t.after(() => client.clear())
  const mock = createMockMyOffersSource(mockLargeAccountOffers)
  const source = (params, s) => params.page === 2 ? Promise.reject(new Error('Page 2 failed')) : mock(params, s)
  await assert.rejects(client.fetchQuery(activeJobsOptions('provider-1', source)), /Page 2 failed/)
})

test('finds one job by post ID and returns null once it is no longer active', async () => {
  const result = await fetchActiveJobs(createMockMyOffersSource(), signal())
  assert.equal(findActiveJob(result, 'mock-post-3').offerId, 'my-offer-3')
  assert.equal(findActiveJob(result, 'mock-post-6'), null) // completed
  assert.equal(findActiveJob(result, 'unknown'), null)
})

test('jobs share the provider account prefix so one invalidation refreshes offers and jobs', () => {
  const account = queryKeys.providerAccount('provider-1')
  assert.deepEqual(activeJobsKey('provider-1').slice(0, account.length), account)
  assert.deepEqual(queryKeys.providerOffers('provider-1').slice(0, account.length), account)
})

test('stage info covers each active status in order', () => {
  assert.deepEqual(['assigned', 'on_the_way', 'in_progress'].map(s => jobStageInfo[s].step), [1, 2, 3])
  assert.equal(isActiveJobStatus('completed'), false)
})
