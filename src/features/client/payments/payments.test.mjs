import assert from 'node:assert/strict'
import { test } from 'node:test'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { getClientDemoRoute } from '../../../clientDemo.routes.ts'
import { createMockOfferScenario, mockOfferPostIds } from '../../../mocks/offers.mock.ts'
import { mockPaymentHistory } from '../../../mocks/payments.mock.ts'
import { createPaymentHistorySource } from './payments.api.ts'
import { paymentStatusLabels } from './payments.labels.ts'
import { paymentHistoryKey, paymentHistoryOptions } from './payments.queries.ts'

function createQueryClient(t) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  t.after(() => client.clear())
  return client
}

test('reads the public gateway history endpoint and caches only supported history fields', async (t) => {
  const client = createQueryClient(t)
  const source = createPaymentHistorySource(async (path, signal) => {
    assert.equal(path, '/v1/payments/mine')
    assert.ok(signal instanceof AbortSignal)
    return mockPaymentHistory.map((entry) => ({
      ...entry,
      settlementPending: true,
      providerPhone: 'should not be cached',
      currency: 'should not be assumed',
    }))
  })

  const history = await client.fetchQuery(paymentHistoryOptions(source))
  assert.deepEqual(history, [{ ...mockPaymentHistory[0], settlementPending: true }, ...mockPaymentHistory.slice(1)])
  assert.deepEqual(client.getQueryData(paymentHistoryKey), history)
  assert.deepEqual(history.map(({ status }) => paymentStatusLabels[status]),
    ['Held', 'Released', 'Fully refunded', '50/50 split confirmed'])
})

test('distinguishes an empty history from a failed request', async (t) => {
  const client = createQueryClient(t)
  assert.deepEqual(await client.fetchQuery(paymentHistoryOptions(async () => [])), [])
  assert.equal(client.getQueryState(paymentHistoryKey).status, 'success')

  client.removeQueries({ queryKey: paymentHistoryKey })
  const failing = paymentHistoryOptions(async () => { throw new Error('Mock payment request failed') })
  await assert.rejects(client.fetchQuery(failing), /Mock payment request failed/)
  assert.equal(client.getQueryState(paymentHistoryKey).status, 'error')
})

test('payment history reflects a mock hold, pending settlement, and confirmed release', async (t) => {
  const client = createQueryClient(t)
  const scenario = createMockOfferScenario(mockPaymentHistory)
  const options = paymentHistoryOptions(scenario.fetchPayments)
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

test('recognizes the payment history URL alongside the existing demo URLs', () => {
  const resolve = (path) => getClientDemoRoute(new URL(path, 'http://localhost:5173'))
  assert.deepEqual(resolve('/client/payments'), { page: 'payments' })
  assert.deepEqual(resolve('/client/payments/'), { page: 'payments' })
  assert.deepEqual(resolve('/?offers-demo'), { page: 'offers' })
  assert.deepEqual(resolve('/client/providers/provider-1'), { page: 'provider', providerId: 'provider-1' })
  assert.equal(resolve('/'), null)
})
