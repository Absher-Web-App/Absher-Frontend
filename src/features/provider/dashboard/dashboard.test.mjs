import assert from 'node:assert/strict'
import { test } from 'node:test'
import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../shared/api/apiError.ts'
import { createMockMyOffersSource, mockMyOffers } from '../../../mocks/provider/myOffers.mock.ts'
import { myOffersOptions } from '../offers/my-offers.queries.ts'
import { DASHBOARD_RECENT_OFFERS, describeLoadError, summarizeRecentOffers } from './dashboard.summary.ts'

const NOW = Date.parse('2026-11-30T12:00:00Z')
const pageOf = (items, total = items.length) => ({ items, page: 1, pageSize: DASHBOARD_RECENT_OFFERS, total })

test('summarises the recent page and says when more offers exist', () => {
  const recent = mockMyOffers.slice(0, DASHBOARD_RECENT_OFFERS)
  const summary = summarizeRecentOffers(pageOf(recent, mockMyOffers.length), NOW)
  assert.equal(summary.total, mockMyOffers.length)
  assert.equal(summary.hasMore, true)
  assert.deepEqual([summary.active, summary.pending, summary.history], [2, 1, 2])
  assert.equal(summary.active + summary.pending + summary.history, recent.length)
  assert.equal(summary.needsRefresh, false)
})

test('an empty account is a summary with zeros, not an error', () => {
  assert.deepEqual(summarizeRecentOffers(pageOf([]), NOW), {
    total: 0, recent: [], active: 0, pending: 0, history: 0, hasMore: false, needsRefresh: false,
  })
})

test('flags a refresh when the preview contradicts backend rules', () => {
  const stale = { ...mockMyOffers[0], post: { ...mockMyOffers[0].post, status: 'assigned' } }
  assert.equal(summarizeRecentOffers(pageOf([stale]), NOW).needsRefresh, true)
})

test('the dashboard preview shares the cache entry with My Offers page 1', async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  t.after(() => client.clear())
  let calls = 0
  const mock = createMockMyOffersSource()
  const source = (params, signal) => { calls++; return mock(params, signal) }
  const params = { page: 1, pageSize: DASHBOARD_RECENT_OFFERS }
  const dashboard = myOffersOptions('provider-1', params, source)
  const offersPage = myOffersOptions('provider-1', params, source)
  assert.deepEqual(dashboard.queryKey, offersPage.queryKey)
  await client.fetchQuery(dashboard)
  await client.fetchQuery(offersPage)
  assert.equal(calls, 1)
})

test('explains load failures without leaking technical detail', () => {
  const http = status => new ApiError('x', { kind: 'http', status, body: undefined, retryAfter: null })
  assert.match(describeLoadError(new ApiError('x', { kind: 'network' }), 'offers'), /reach the server/)
  assert.match(describeLoadError(new ApiError('x', { kind: 'invalid-response' }), 'offers'), /unexpected format/)
  assert.match(describeLoadError(http(403), 'offers'), /permission/)
  assert.equal(describeLoadError(http(500), 'offers'), 'Could not load your offers.')
  assert.equal(describeLoadError(new Error('boom'), 'offers'), 'Could not load your offers.')
})
