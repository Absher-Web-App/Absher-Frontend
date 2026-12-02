import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isPostExpired } from '../feed/feed.types.ts'
import { mockMyOffers } from '../../../mocks/provider/myOffers.mock.ts'
import { getOfferStatusInfo, getOfferView, groupOffers } from './offer-status.rules.ts'

const NOW = Date.parse('2026-11-30T12:00:00Z')
const future = '2026-12-01T12:00:00Z'
const past = '2026-11-30T11:00:00Z'

function offer(status, postStatus, postExtra = {}) {
  return {
    status,
    post: { status: postStatus, timingType: 'asap', expiresAt: future, scheduledAt: null, ...postExtra },
  }
}

test('maps every offer/post combination to one view', () => {
  const cases = [
    ['pending', 'open', 'awaiting_client'],
    ['pending', 'expired', 'post_closed'],
    ['pending', 'cancelled', 'post_closed'],
    ['pending', 'assigned', 'post_closed'],
    ['accepted', 'assigned', 'active_job'],
    ['accepted', 'on_the_way', 'active_job'],
    ['accepted', 'in_progress', 'active_job'],
    ['accepted', 'completed', 'job_completed'],
    ['accepted', 'open', 'out_of_sync'],
    ['accepted', 'cancelled', 'out_of_sync'],
    ['rejected', 'assigned', 'not_selected'],
    ['rejected', 'cancelled', 'not_selected'],
    ['cancelled', 'open', 'cancelled_by_client'],
    ['withdrawn', 'open', 'withdrawn'],
  ]
  for (const [offerStatus, postStatus, expected] of cases) {
    assert.equal(getOfferView(offer(offerStatus, postStatus), NOW), expected, `${offerStatus} + ${postStatus}`)
  }
})

test('a pending offer closes when its ASAP post passes expires_at, even before the backend marks it expired', () => {
  assert.equal(getOfferView(offer('pending', 'open', { expiresAt: past }), NOW), 'post_closed')
  assert.equal(getOfferView(offer('pending', 'open', { expiresAt: future }), NOW), 'awaiting_client')
  assert.equal(getOfferView(offer('pending', 'open', { expiresAt: '2026-11-30T12:00:00Z' }), NOW), 'post_closed')
  assert.equal(getOfferView(offer('pending', 'open', { timingType: 'scheduled', expiresAt: null, scheduledAt: past }), NOW), 'awaiting_client')
  assert.equal(isPostExpired({ status: 'expired', timingType: 'scheduled', expiresAt: null }, NOW), true)
})

test('edit and withdraw stay locked for every state until UX-1 is approved', () => {
  for (const status of ['pending', 'accepted', 'rejected', 'cancelled', 'withdrawn']) {
    const info = getOfferStatusInfo(offer(status, 'open'), NOW)
    assert.equal(info.canEdit, false)
    assert.equal(info.canWithdraw, false)
  }
})

test('only an active job may show client contact', () => {
  for (const [status, postStatus, expected] of [
    ['accepted', 'assigned', true], ['accepted', 'in_progress', true],
    ['accepted', 'completed', false], ['cancelled', 'open', false], ['pending', 'open', false],
  ]) {
    assert.equal(getOfferStatusInfo(offer(status, postStatus), NOW).canSeeClientContact, expected)
  }
})

test('asks for a refetch only when the cache contradicts the backend rules', () => {
  const refetch = (status, postStatus, extra) => getOfferStatusInfo(offer(status, postStatus, extra), NOW).shouldRefetch
  assert.equal(refetch('pending', 'assigned'), true)   // accepting another offer rejects pending ones
  assert.equal(refetch('pending', 'cancelled'), true)  // permanent cancel rejects pending ones
  assert.equal(refetch('accepted', 'open'), true)      // cancel-and-reopen marks the accepted offer cancelled
  assert.equal(refetch('pending', 'expired'), false)   // expiry legitimately leaves offers pending
  assert.equal(refetch('pending', 'open', { expiresAt: past }), false)
  assert.equal(refetch('accepted', 'assigned'), false)
  assert.equal(refetch('rejected', 'assigned'), false)
})

test('every view has a label and a description', () => {
  for (const status of ['pending', 'accepted', 'rejected', 'cancelled', 'withdrawn']) {
    for (const postStatus of ['open', 'assigned', 'completed', 'expired']) {
      const info = getOfferStatusInfo(offer(status, postStatus), NOW)
      assert.ok(info.label && info.description, `${status} + ${postStatus}`)
    }
  }
})

test('groups the mock offers into active, pending and history in backend order', () => {
  const groups = groupOffers(mockMyOffers, NOW)
  const ids = list => list.map(({ id }) => id)
  assert.deepEqual(ids(groups.active), ['my-offer-2', 'my-offer-3', 'my-offer-8'])
  assert.deepEqual(ids(groups.pending), ['my-offer-1'])
  assert.deepEqual(ids(groups.history), ['my-offer-4', 'my-offer-5', 'my-offer-6', 'my-offer-7', 'my-offer-9'])
})
