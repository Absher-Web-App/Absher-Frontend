import assert from 'node:assert/strict'
import test from 'node:test'
import { parseProviderProfile } from './profile.types.ts'
import { profileUpdateSchema } from './profile.schema.ts'
import { createProviderDatabase } from '../../../mocks/provider/database.ts'

const profile = { id: 'profile-1', displayName: 'Provider', city: 'City', photoUrl: null, bio: null, avgRating: null, completedJobsCount: 0 }

test('profile normalizes numeric strings, keeps nullable values and excludes private fields', () => {
  assert.deepEqual(parseProviderProfile({ ...profile, avgRating: '4.75', completedJobsCount: '12',
    phone: 'private', email: 'private', adminNotes: 'private', passwordHash: 'private' }, profile.id),
  { ...profile, avgRating: 4.75, completedJobsCount: 12 })
  assert.deepEqual(parseProviderProfile(profile, profile.id), profile)
})

test('profile rejects mismatched IDs, unsafe photos, invalid ratings and counts', () => {
  for (const change of [{ id: 'another-profile' }, { avgRating: '' }, { avgRating: 'NaN' }, { avgRating: 6 },
    { completedJobsCount: null }, { completedJobsCount: -1 }, { completedJobsCount: 1.5 },
    { photoUrl: 'javascript:alert(1)' }, { photoUrl: '//other.test/photo' }, { photoUrl: '/\\other.test/photo' }]) {
    assert.throws(() => parseProviderProfile({ ...profile, ...change }, profile.id))
  }
  for (const photoUrl of ['https://example.test/photo.png', '/images/profile.png']) {
    assert.equal(parseProviderProfile({ ...profile, photoUrl }, profile.id).photoUrl, photoUrl)
  }
})

test('bio payload permits clearing and contains no read-only statistics or photo', () => {
  assert.deepEqual(profileUpdateSchema.parse({ bio: ' A bio ', avgRating: 5, completedJobsCount: 100, photoUrl: 'photo' }), { bio: 'A bio' })
  assert.deepEqual(profileUpdateSchema.parse({ bio: '   ' }), { bio: '' })
  assert.equal(profileUpdateSchema.safeParse({ bio: null }).success, false)
})

test('mock bio update is confirmed by a fresh read and leaves statistics unchanged', async () => {
  const db = createProviderDatabase(profile.id)
  const signal = new AbortController().signal
  const before = await db.getProfile(signal)
  await db.updateProfile({ bio: ' New bio ', avgRating: 5, completedJobsCount: 99 })
  assert.deepEqual(await db.getProfile(signal), { ...before, bio: 'New bio' })
  await db.updateProfile({ bio: '' })
  assert.equal((await db.getProfile(signal)).bio, '')
  const nextSession = createProviderDatabase(profile.id)
  assert.equal((await nextSession.getProfile(signal)).bio, before.bio)
  db.dispose()
  nextSession.dispose()
})
