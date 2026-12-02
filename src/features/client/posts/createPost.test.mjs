import assert from 'node:assert/strict'
import test from 'node:test'
import { createPostSchema } from './createPost.schema.ts'

const draft = {
  categoryId: 'category', description: ' Grocery delivery ', city: 'City', area: 'Area',
  exact_address: '', latitude: '', longitude: '', max_price: '12.50',
  timing_type: 'asap', localTime: '2099-01-02T16:30',
}

test('each timing mode sends only its own future timestamp', () => {
  for (const timing of ['asap', 'scheduled']) {
    const result = createPostSchema.parse({ ...draft, timing_type: timing })
    const timestamp = new Date(draft.localTime).toISOString()
    assert.equal(result.expires_at, timing === 'asap' ? timestamp : null)
    assert.equal(result.scheduled_at, timing === 'scheduled' ? timestamp : null)
    assert.equal(result.description, 'Grocery delivery')
    assert.equal(result.exact_address, null)
    assert.equal(result.latitude, null)
    assert.equal(result.longitude, null)
    assert.equal(result.max_price, 12.5)
    assert.equal(createPostSchema.safeParse({ ...draft, timing_type: timing, localTime: '2000-01-01T12:00' }).success, false)
  }
})

test('empty required values and invalid prices or coordinates are rejected', () => {
  for (const change of [
    { categoryId: '' }, { city: ' ' }, { area: '' },
    { max_price: '0' }, { max_price: '-1' }, { max_price: '1.001' }, { max_price: '10000000000' },
    { latitude: '0' }, { longitude: '0' }, { latitude: '91', longitude: '0' },
    { latitude: '0', longitude: '-181' }, { latitude: 'abc', longitude: '12' },
    { localTime: '' }, { timing_type: 'unknown' },
  ]) assert.equal(createPostSchema.safeParse({ ...draft, ...change }).success, false, JSON.stringify(change))
})

test('zero and inclusive coordinate boundaries are valid pairs', () => {
  for (const [latitude, longitude] of [[0, 0], [-90, 180], [90, -180]]) {
    const result = createPostSchema.parse({ ...draft, latitude: String(latitude), longitude: String(longitude) })
    assert.equal(result.latitude, latitude)
    assert.equal(result.longitude, longitude)
  }
})

test('description must meet the gateway length limits in either timing mode', () => {
  const { description: _description, ...withoutDescription } = draft
  for (const timing_type of ['asap', 'scheduled']) {
    for (const description of ['', '  ', 'Too short', 'x'.repeat(1001), undefined]) {
      assert.equal(createPostSchema.safeParse({ ...draft, timing_type, description }).success, false)
    }
    assert.equal(createPostSchema.safeParse({ ...withoutDescription, timing_type }).success, false)
  }
})
