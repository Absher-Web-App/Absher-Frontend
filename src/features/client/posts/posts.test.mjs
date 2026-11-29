import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOwnedPost, parseOwnedPostList } from './posts.types.ts'

const summary = {
  id: 'post-1', clientId: 'client-1', category: { id: 'delivery', nameEn: 'Delivery' },
  description: 'Deliver groceries', city: 'City', area: 'Area', maxPrice: 20,
  timingType: 'scheduled', expiresAt: null, scheduledAt: '2099-01-01T12:00:00Z',
  status: 'open', isExpired: false, offersCount: 2,
}
const detail = { ...summary, exactAddress: 'Private street', longitude: 0, latitude: 0 }

test('list accepts summaries and strips detail-only fields from full records', () => {
  assert.deepEqual(parseOwnedPostList([], 'client-1'), [])
  assert.deepEqual(parseOwnedPostList([summary], 'client-1'), [summary])
  assert.deepEqual(parseOwnedPostList([{ ...detail, counterpartyPhone: 'private' }], 'client-1'), [summary])
})

test('owned detail preserves the client location and omits counterparty contact', () => {
  const result = parseOwnedPost({ ...detail, counterpartyPhone: 'private' }, 'client-1', 'post-1')
  assert.deepEqual(result, detail)
})

test('foreign or mismatched records produce a generic unavailable response', () => {
  const unavailable = error => error.details.status === 404
  assert.throws(() => parseOwnedPost(detail, 'client-2', 'post-1'), unavailable)
  assert.throws(() => parseOwnedPost(detail, 'client-1', 'post-2'), unavailable)
  assert.throws(() => parseOwnedPostList([summary], 'client-2'), unavailable)
})

test('invalid count, status and malformed coordinates cannot enter the cache', () => {
  const invalid = error => error.details.kind === 'invalid-response'
  for (const override of [{ offersCount: -1 }, { status: 'expired' }, { latitude: null }]) {
    assert.throws(() => parseOwnedPost({ ...detail, ...override }, 'client-1', 'post-1'), invalid)
  }
})
