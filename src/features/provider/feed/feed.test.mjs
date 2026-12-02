import assert from 'node:assert/strict'
import test from 'node:test'
import { feedFiltersSchema, parseFeedSearch, feedSearchParams, changedFeedFilters, priceMinorUnits } from './feedFilters.schema.ts'
import { isOpenPost, parseOpenPostsPage } from './feed.types.ts'
import { createProviderDatabase } from '../../../mocks/provider/database.ts'

const now = Date.parse('2026-12-01T10:00:00Z')
const filters = feedFiltersSchema.parse({})
const post = { id: 'post-1', category: { id: 'category-1', nameEn: 'Returned category' }, description: 'Public description',
  city: 'City', area: 'Area', maxPrice: '50.1', timingType: 'asap', expiresAt: '2026-12-01T11:00:00Z', scheduledAt: null,
  status: 'open', offersCount: 0 }
const page = items => ({ items, page: 1, pageSize: 20, total: items.length })

test('feed filters round-trip through the URL and reset page when applied', () => {
  const input = { categoryId: ' category-1 ', city: ' City ', area: 'Area', timingType: 'asap', maxPrice: '001.2', page: 4, pageSize: 10 }
  const parsed = feedFiltersSchema.parse(input)
  assert.equal(parsed.maxPrice, '1.20')
  assert.equal(parsed.city, 'City')
  assert.deepEqual(parseFeedSearch(feedSearchParams(parsed)).data, parsed)
  assert.equal(changedFeedFilters(parsed).page, 1)
  assert.equal(changedFeedFilters(parsed).pageSize, 10)
  assert.deepEqual(parseFeedSearch(new URLSearchParams()).data, { page: 1, pageSize: 20 })
  assert.equal(parseFeedSearch(new URLSearchParams('maxPrice=&timingType=&city=')).success, true)
})

test('feed rejects invalid prices, unbounded pagination, invalid timing and all unconfirmed sorting', () => {
  for (const change of [{ maxPrice: '0' }, { maxPrice: '-1' }, { maxPrice: '1.001' }, { maxPrice: '1e2' },
    { maxPrice: '10000000000' }, { page: 0 }, { page: 1.5 }, { page: 1_000_001 }, { page: 'NaN' },
    { pageSize: 0 }, { pageSize: 101 }, { timingType: 'later' }, { sort: 'created_at' }]) {
    assert.equal(feedFiltersSchema.safeParse(change).success, false, JSON.stringify(change))
  }
  assert.equal(parseFeedSearch(new URLSearchParams('sort=price')).success, false)
  assert.equal(feedSearchParams(feedFiltersSchema.parse({ admin: true })).has('admin'), false)
  assert.equal(priceMinorUnits('9999999999.99'), 999999999999n)
  assert.equal(priceMinorUnits('0.01'), 1n)
})

test('feed public allowlist strips client contact, identity, coordinates and nested private fields', () => {
  const result = parseOpenPostsPage(page([{ ...post, category: { ...post.category, adminNotes: 'private' },
    clientId: 'private', phone: 'private', exactAddress: 'private', latitude: 12, longitude: 34,
    contact: { phone: 'private' }, adminNotes: 'private' }]), filters, now)
  assert.deepEqual(result.items, [{ ...post, maxPrice: '50.10' }])
  assert.doesNotMatch(JSON.stringify(result), /private|latitude|longitude|clientId/)
})

test('feed excludes expired, server-expired and non-open posts and preserves server pagination', () => {
  const rows = [post, { ...post, id: 'expired', expiresAt: new Date(now).toISOString() },
    { ...post, id: 'server-expired', isExpired: true }, { ...post, id: 'assigned', status: 'assigned' },
    { ...post, id: 'scheduled', timingType: 'scheduled', scheduledAt: new Date(now + 1000).toISOString(), expiresAt: null }]
  const result = parseOpenPostsPage(page(rows), filters, now)
  assert.deepEqual(result.items.map(item => item.id), ['post-1', 'scheduled'])
  assert.equal(result.total, rows.length)
  assert.equal(isOpenPost(post, Date.parse(post.expiresAt)), false)
  assert.equal(isOpenPost(post, Date.parse(post.expiresAt) - 1), true)
})

test('feed rejects malformed and mismatched responses before caching', () => {
  for (const change of [{ maxPrice: null }, { maxPrice: '1.001' }, { status: 'unknown' }, { offersCount: -1 },
    { expiresAt: null }, { expiresAt: 'tomorrow' }, { timingType: 'scheduled', scheduledAt: null }]) {
    assert.throws(() => parseOpenPostsPage(page([{ ...post, ...change }]), filters, now))
  }
  for (const response of [{ ...page([post]), page: 2 }, { ...page([post]), pageSize: 10 },
    { ...page([post]), total: 0 }, page([post, post]), { items: null }]) {
    assert.throws(() => parseOpenPostsPage(response, filters, now))
  }
})

test('mock feed filters eligibility before pagination and supports every filter', async () => {
  const db = createProviderDatabase('profile-1')
  const signal = new AbortController().signal
  const first = await db.getPosts(feedFiltersSchema.parse({ pageSize: 10 }), signal)
  const second = await db.getPosts(feedFiltersSchema.parse({ page: 2, pageSize: 10 }), signal)
  assert.equal(first.total, 28)
  assert.equal(first.items.length, 10)
  assert.equal(second.items.length, 10)
  assert.equal(new Set([...first.items, ...second.items].map(item => item.id)).size, 20)
  const target = first.items[0]
  const selected = await db.getPosts(feedFiltersSchema.parse({ categoryId: target.category.id, city: target.city,
    area: target.area, timingType: target.timingType, maxPrice: target.maxPrice }), signal)
  assert.deepEqual(selected.items.map(item => item.id), [target.id])
  const empty = await db.getPosts(feedFiltersSchema.parse({ city: 'No matching city' }), signal)
  assert.deepEqual(empty.items, [])
  assert.equal(empty.total, 0)
  const asap = await db.getPosts(feedFiltersSchema.parse({ timingType: 'asap' }), signal)
  assert.equal(asap.total, 2)
  assert.ok(asap.items.every(item => isOpenPost(item)))
  db.dispose()
})

test('mock reads abort and disposed sessions reject pending bio writes', async () => {
  const db = createProviderDatabase('profile-1')
  const controller = new AbortController()
  const read = db.getPosts(filters, controller.signal)
  controller.abort()
  await assert.rejects(read, { name: 'AbortError' })
  const write = db.updateProfile({ bio: 'Should not survive logout' })
  db.dispose()
  await assert.rejects(write, { name: 'AbortError' })
})
