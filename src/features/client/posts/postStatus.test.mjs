import test from 'node:test'
import assert from 'node:assert/strict'
import { nextOpenExpiry, postStatusLabel } from './postStatus.ts'

const deadline = '2030-01-03T10:00:00Z'
const end = Date.parse(deadline)
const open = { status: 'open', timingType: 'asap', expiresAt: deadline, isExpired: false, offersCount: 0 }

test('open labels distinguish offers and prioritize server or time-based expiry', () => {
  assert.equal(postStatusLabel(open, end - 1), 'Waiting for Providers')
  assert.equal(postStatusLabel({ ...open, offersCount: 1 }, end - 1), 'Offers Received')
  assert.equal(postStatusLabel({ ...open, offersCount: 1 }, end), 'Expired')
  assert.equal(postStatusLabel({ ...open, offersCount: 1, isExpired: true }, end - 1), 'Expired')
  assert.equal(postStatusLabel({ ...open, timingType: 'scheduled', expiresAt: null }, end), 'Waiting for Providers')
})

test('active and historical labels survive an elapsed offer deadline', () => {
  for (const [status, expected] of Object.entries({
    assigned: 'Provider Assigned', on_the_way: 'Provider On the Way', in_progress: 'Work in Progress',
    completed: 'Completed', cancelled: 'Cancelled',
  })) {
    assert.equal(postStatusLabel({ ...open, status, isExpired: true }, end + 1), expected)
  }
})

test('refetch at the nearest future deadline of an unexpired open ASAP post', () => {
  const later = { ...open, expiresAt: new Date(end + 2000).toISOString() }
  const sooner = { ...open, expiresAt: new Date(end + 1000).toISOString() }
  assert.equal(nextOpenExpiry([open, later, sooner], end), end + 1000)
  assert.equal(nextOpenExpiry([open, { ...later, status: 'assigned' },
    { ...later, isExpired: true }, { ...later, timingType: 'scheduled' }], end), undefined)
})
