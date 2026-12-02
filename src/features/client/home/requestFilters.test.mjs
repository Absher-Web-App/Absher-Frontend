import test from 'node:test'
import assert from 'node:assert/strict'
import { matchesFilter, requestBadge, requestLocation, requestTiming } from './requestFilters.ts'

const now = Date.parse('2030-01-03T10:00:00Z')
const open = { status: 'open', timingType: 'asap', expiresAt: '2030-01-03T11:00:00Z', isExpired: false }

test('statuses map to the design badges and filter tabs', () => {
  assert.equal(requestBadge(open, now).label, 'قيد الانتظار')
  for (const status of ['assigned', 'on_the_way', 'in_progress']) {
    assert.equal(requestBadge({ ...open, status }, now).label, 'قيد التنفيذ')
    assert.ok(matchesFilter({ ...open, status }, 'active', now))
  }
  assert.ok(matchesFilter(open, 'waiting', now))
  assert.ok(matchesFilter({ ...open, status: 'completed' }, 'completed', now))
  assert.ok(matchesFilter({ ...open, status: 'cancelled' }, 'cancelled', now))
  assert.ok(!matchesFilter({ ...open, status: 'cancelled' }, 'waiting', now))
})

test('expired open requests leave the waiting tab but stay under all', () => {
  const expired = { ...open, expiresAt: '2030-01-03T09:00:00Z' }
  assert.equal(requestBadge(expired, now).tone, 'expired')
  assert.ok(!matchesFilter(expired, 'waiting', now))
  assert.ok(matchesFilter(expired, 'all', now))
  assert.equal(requestBadge({ ...open, isExpired: true }, now).tone, 'expired')
})

test('timing and location read naturally in Arabic', () => {
  assert.equal(requestTiming({ timingType: 'asap', scheduledAt: null }, now), 'مطلوب بأسرع وقت ممكن')
  assert.match(requestTiming({ timingType: 'scheduled', scheduledAt: '2030-01-03T12:00:00Z' }, now), /^مراد تنفيذه .*ساعتين/)
  assert.match(requestTiming({ timingType: 'scheduled', scheduledAt: '2030-01-03T08:00:00Z' }, now), /^كان موعده /)
  assert.equal(requestLocation({ city: 'دمشق', area: 'المزة' }), 'دمشق-المزة')
  assert.equal(requestLocation({ city: 'دمشق', area: ' ' }), 'دمشق')
})
