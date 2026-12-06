import assert from 'node:assert/strict'
import { test } from 'node:test'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { createMockOfferScenario, mockOfferPostIds } from '../../../mocks/offers.mock.ts'
import { mockPaymentHistory } from '../../../mocks/payments.mock.ts'
import { createPaymentHistorySource } from './payments.api.ts'
import { paymentStatusLabels } from './payments.labels.ts'
import { paymentHistoryKey as makePaymentHistoryKey, paymentHistoryOptions } from './payments.queries.ts'

const paymentHistoryKey = makePaymentHistoryKey('client-1')

function createQueryClient(t) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  t.after(() => client.clear())
  return client
}

test('reads the public gateway history endpoint and caches only supported history fields', async (t) => {
  const client = createQueryClient(t)
  let page = 0
  const source = createPaymentHistorySource(async (path, signal) => {
    page++
    assert.equal(path, `/payments/mine?page=${page}&limit=50`)
    assert.ok(signal instanceof AbortSignal)
    const data = (page === 1 ? mockPaymentHistory.slice(0, 3) : mockPaymentHistory.slice(3)).map(({ amount, ...entry }) => ({
      ...entry, totalAmount: amount,
      settlementPending: true,
      providerPhone: 'should not be cached',
      currency: 'should not be assumed',
    }))
    return { data, page, limit: 50, total: 51 }
  })

  const history = await client.fetchQuery(paymentHistoryOptions('client-1', source))
  assert.equal(page, 2)
  assert.deepEqual(history, [{ ...mockPaymentHistory[0], settlementPending: true }, ...mockPaymentHistory.slice(1)])
  assert.deepEqual(client.getQueryData(paymentHistoryKey), history)
  assert.deepEqual(history.map(({ status }) => paymentStatusLabels[status].ar),
    ['محجوز', 'تم التحويل للمزوّد', 'مسترد بالكامل', 'تأكّد التقسيم 50/50'])
})

test('distinguishes an empty history from a failed request', async (t) => {
  const client = createQueryClient(t)
  assert.deepEqual(await client.fetchQuery(paymentHistoryOptions('client-1', async () => [])), [])
  assert.equal(client.getQueryState(paymentHistoryKey).status, 'success')

  client.removeQueries({ queryKey: paymentHistoryKey })
  const failing = paymentHistoryOptions('client-1', async () => { throw new Error('Mock payment request failed') })
  await assert.rejects(client.fetchQuery(failing), /Mock payment request failed/)
  assert.equal(client.getQueryState(paymentHistoryKey).status, 'error')
})

test('payment history reflects a mock hold, pending settlement, and confirmed release', async (t) => {
  const client = createQueryClient(t)
  const scenario = createMockOfferScenario(mockPaymentHistory)
  const options = paymentHistoryOptions('client-1', scenario.fetchPayments)
  const postId = mockOfferPostIds.withOffers
  const findPayment = () => client.getQueryData(paymentHistoryKey).find((payment) => payment.postId === postId)
  const refresh = () => client.invalidateQueries({ queryKey: paymentHistoryKey })

  await client.fetchQuery(options)
  t.after(new QueryObserver(client, options).subscribe(() => {}))
  assert.equal(findPayment(), undefined)

  await scenario.submit(postId, { offerId: 'offer-1', action: 'accept' })
  await refresh()
  assert.equal(findPayment().status, 'held')
  assert.ok(findPayment().heldAt)

  scenario.advanceJob(postId, 'on_the_way')
  scenario.advanceJob(postId, 'in_progress')
  await scenario.completeAndRate(postId, { rating: 5 })
  await refresh()
  assert.equal(findPayment().status, 'held')
  assert.equal(findPayment().settlementPending, true)
  assert.equal(findPayment().settledAt, undefined)

  scenario.confirmSettlement(postId)
  await refresh()
  assert.equal(findPayment().status, 'released')
  assert.equal(findPayment().settlementPending, undefined)
  assert.ok(findPayment().settledAt)
  assert.equal(client.getQueryData(paymentHistoryKey).length, mockPaymentHistory.length + 1)
})

