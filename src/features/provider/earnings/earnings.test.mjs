import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MutationObserver, QueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../shared/api/apiError.ts'
import { createMockProviderStore } from '../../../mocks/provider/myOffers.mock.ts'
import { createEarningsSource, fetchEarnings } from './earnings.api.ts'
import { earningsOptions } from './earnings.queries.ts'
import { formatAmount, getEarningInfo } from './earnings.rules.ts'
import { jobActionOptions } from '../jobs/job-actions.mutations.ts'
import { activeJobsOptions } from '../jobs/jobs.queries.ts'
import { findActiveJob } from '../jobs/jobs.api.ts'

const PROVIDER = 'provider-1'
const signal = new AbortController().signal
const all = { page: 1, pageSize: 50 }
const byOffer = page => Object.fromEntries(page.items.map(entry => [entry.offerId, entry]))

test('calls GET /payments/earnings with paging and rejects bad paging locally', async () => {
  const calls = []
  const source = createEarningsSource(async path => {
    calls.push(path)
    return { totalEarned: 200, heldPending: 50, payouts: { data: [], page: 2, limit: 10, total: 0 } }
  })
  const result = await fetchEarnings(source, { page: 2, pageSize: 10 }, signal)
  assert.deepEqual(calls, ['/payments/earnings?page=2&limit=10'])
  assert.deepEqual(result, { items: [], page: 2, pageSize: 10, total: 0, totals: { paidOut: 200, held: 50 }, currency: null })
  await assert.rejects(fetchEarnings(source, { page: 0, pageSize: 10 }, signal), RangeError)
  await assert.rejects(fetchEarnings(source, { page: 1, pageSize: 51 }, signal), RangeError)
  assert.equal(calls.length, 1)
})

test('the seed has one payment per accepted or cancelled offer, in all four states', async () => {
  const page = await fetchEarnings(createMockProviderStore().fetchEarnings, all, signal)
  const rows = byOffer(page)
  assert.deepEqual(Object.keys(rows).sort(), ['my-offer-2', 'my-offer-3', 'my-offer-5', 'my-offer-6', 'my-offer-8'])
  assert.equal(rows['my-offer-2'].status, 'held')
  assert.equal(rows['my-offer-6'].status, 'released')
  assert.equal(rows['my-offer-5'].status, 'split_50_50')
  assert.deepEqual(page.totals, { paidOut: 144 + 55, held: 180 + 90 + 140 })
  assert.equal(page.currency, null)
})

test('the four statuses are labelled distinctly and payouts are never estimated', () => {
  const base = { totalAmount: 180, providerPayoutAmount: 0, platformFeeAmount: 0, clientRefundAmount: 0, postStatus: 'assigned' }
  assert.deepEqual(getEarningInfo({ ...base, status: 'held' }).payout, null)
  assert.equal(getEarningInfo({ ...base, status: 'held' }).label, 'محجوز')
  assert.equal(getEarningInfo({ ...base, status: 'released', providerPayoutAmount: 162 }).payout, 162)
  assert.equal(getEarningInfo({ ...base, status: 'refunded_full', clientRefundAmount: 180 }).payout, 0)
  assert.equal(getEarningInfo({ ...base, status: 'split_50_50', providerPayoutAmount: 90 }).label, 'مقسوم 50/50')
  const labels = ['held', 'released', 'refunded_full', 'split_50_50'].map(status => getEarningInfo({ ...base, status }).label)
  assert.equal(new Set(labels).size, 4)
})

test('a completed job with a held payment is "release pending" with no payout until settled', async () => {
  const store = createMockProviderStore()
  store.simulateClientComplete('mock-post-2')
  let row = byOffer(await fetchEarnings(store.fetchEarnings, all, signal))['my-offer-2']
  assert.equal(row.status, 'held')
  assert.equal(getEarningInfo(row).view, 'release_pending')
  assert.equal(getEarningInfo(row).payout, null)

  assert.equal(store.settleQueuedReleases(), 1)
  row = byOffer(await fetchEarnings(store.fetchEarnings, all, signal))['my-offer-2']
  assert.equal(getEarningInfo(row).view, 'released')
  assert.equal(row.providerPayoutAmount + row.platformFeeAmount, 180)
  assert.equal(getEarningInfo(row).payout, row.providerPayoutAmount)
})

test('client cancellation settles 100% refund before departure and 50/50 after', async () => {
  const store = createMockProviderStore()
  store.simulateClientCancel('mock-post-2') // assigned
  store.simulateClientCancel('mock-post-3') // on the way
  const rows = byOffer(await fetchEarnings(store.fetchEarnings, all, signal))
  assert.equal(rows['my-offer-2'].status, 'refunded_full')
  assert.equal(rows['my-offer-2'].clientRefundAmount, 180)
  assert.equal(getEarningInfo(rows['my-offer-2']).payout, 0)
  assert.equal(rows['my-offer-3'].status, 'split_50_50')
  assert.equal(rows['my-offer-3'].providerPayoutAmount, 45)
  assert.equal(rows['my-offer-3'].clientRefundAmount, 45)
})

test('a successful depart does not change earnings: no optimistic payout', async t => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  t.after(() => client.clear())
  const store = createMockProviderStore()
  const earnings = earningsOptions(PROVIDER, all, store.fetchEarnings)
  const before = await client.fetchQuery(earnings)
  const job = findActiveJob(await client.fetchQuery(activeJobsOptions(PROVIDER, store.fetchOffers)), 'mock-post-2')
  await new MutationObserver(client, jobActionOptions(client, PROVIDER, store.performJobAction)).mutate({ job, action: 'depart' })
  assert.equal(client.getQueryState(earnings.queryKey).isInvalidated, true)
  const after = await client.fetchQuery({ ...earnings, staleTime: 0 })
  assert.deepEqual(after.totals, before.totals)
  assert.equal(byOffer(after)['my-offer-2'].status, 'held')
})

test('rejects amounts sent as text and inconsistent settlement times', async () => {
  const valid = await createMockProviderStore().fetchEarnings(all, signal)
  const reject = async page => assert.rejects(fetchEarnings(async () => page, all, signal), e => e instanceof ApiError && e.details.kind === 'invalid-response')
  await reject({ ...valid, items: valid.items.map(item => ({ ...item, totalAmount: item.totalAmount.toFixed(2) })) })
  await reject({ ...valid, items: valid.items.map(item => ({ ...item, settledAt: null, status: 'released' })) })
  await reject({ ...valid, items: valid.items.map(item => ({ ...item, providerPayoutAmount: -1 })) })
  await reject({ ...valid, currency: 'riyal' })
})

test('strips unknown fields and keeps missing totals and currency as null', async () => {
  const valid = await createMockProviderStore().fetchEarnings(all, signal)
  const page = await fetchEarnings(async () => ({
    ...valid, totals: undefined, currency: undefined,
    items: valid.items.map(item => ({ ...item, clientPhone: '0500000000', clientId: 'c-1' })),
  }), all, signal)
  assert.equal(page.totals, null)
  assert.equal(page.currency, null)
  assert.ok(page.items.every(item => !('clientPhone' in item) && !('clientId' in item)))
})

test('amounts show a currency only when the backend sends one', () => {
  assert.equal(formatAmount(162, null), '162.00')
  assert.equal(formatAmount(0.1 + 0.2, null), '0.30')
  assert.equal(formatAmount(45, 'SAR'), '45.00 SAR')
})
